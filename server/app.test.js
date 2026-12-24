import Anthropic from '@anthropic-ai/sdk'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { after, before, beforeEach, describe, mock, test } from 'node:test'
import { createApp } from './app.js'
import { createClaudeReviewer } from './reviewers/claude.js'
import { createGroqReviewer } from './reviewers/groq.js'
import { createOllamaReviewer } from './reviewers/ollama.js'

// Runs the real app against a local stand-in for the AI providers' APIs
const REVIEW = { is_resume: true, score: 82, summary: 'Good.', strengths: ['Clear'], improvements: ['Add metrics'] }
const { score, summary, strengths, improvements } = REVIEW
const FEEDBACK = { score, summary, strengths, improvements }

const fixture = (name) => readFile(new URL(`./fixtures/${name}`, import.meta.url))
const pdf = await fixture('resume.pdf')
const docx = await fixture('resume.docx')

let aiUrl, reply, requests
const servers = []

async function listen(handler) {
  const server = http.createServer(handler)
  servers.push(server)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${server.address().port}`
}

before(async () => {
  mock.method(console, 'error', () => {})
  aiUrl = await listen(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    requests.push(JSON.parse(body))
    res.writeHead(reply.status, { 'content-type': 'application/json' }).end(JSON.stringify(reply.body))
  })
})
after(() => {
  for (const server of servers) {
    server.close()
    server.closeAllConnections()
  }
})
beforeEach(() => {
  requests = []
})

async function post(url, content, headers = {}) {
  const form = new FormData()
  if (content) form.append('resume', new Blob([content]), 'resume')
  const res = await fetch(`${url}/api/review`, { method: 'POST', body: form, headers: { origin: url, ...headers } })
  return { status: res.status, body: await res.json() }
}

async function assertFailures(url, cases) {
  for (const [aiReply, status] of cases) {
    reply = aiReply
    const res = await post(url, pdf)
    assert.equal(res.status, status)
    assert.equal(res.body.success, false)
    assert.doesNotMatch(res.body.error, /secret/)
  }
}

describe('Ollama', () => {
  const message = (review, done_reason = 'stop') => ({
    status: 200,
    body: { message: { role: 'assistant', content: JSON.stringify(review) }, done_reason },
  })
  const start = (url) =>
    listen(createApp({ review: createOllamaReviewer({ url, model: 'test-model' }) }))
  let url

  before(async () => {
    url = await start(aiUrl)
  })
  beforeEach(() => {
    reply = message(REVIEW)
  })

  test('reviews the text of a PDF and a DOCX', async () => {
    for (const file of [pdf, docx]) {
      const res = await post(url, file)
      assert.equal(res.status, 200)
      assert.deepEqual(res.body, { success: true, feedback: FEEDBACK })
      assert.match(requests.at(-1).messages[1].content, /Sample Candidate, Software Engineer/)
    }
    assert.equal(requests[0].model, 'test-model')
  })

  test('rejects bad uploads without calling the model', async () => {
    assert.equal((await post(url, null)).status, 400)
    assert.equal((await post(url, 'plain text')).status, 415)
    assert.equal((await post(url, 'PK\x03\x04 broken')).status, 422)
    assert.equal((await post(url, '%PDF-1.4 broken')).status, 422)
    assert.match((await post(url, await fixture('no-text.pdf'))).body.error, /Scanned documents/)
    assert.equal((await post(url, Buffer.alloc(5 * 1024 * 1024 + 1))).status, 413)
    assert.equal((await post(url, pdf, { origin: 'https://other.example' })).status, 403)
    assert.equal(requests.length, 0)
  })

  test('rejects documents that are not resumes', async () => {
    reply = message({ ...REVIEW, is_resume: false })
    const res = await post(url, pdf)
    assert.equal(res.status, 422)
    assert.match(res.body.error, /doesn't look like a resume/)
  })

  test('reports failures without leaking details', () =>
    assertFailures(url, [
      [{ status: 500, body: { error: 'secret detail' } }, 500],
      [message(REVIEW, 'length'), 500],
      [message({ ...REVIEW, score: 500 }), 500],
    ]))

  test('explains how to fix a missing model or a stopped Ollama', async () => {
    reply = { status: 404, body: { error: 'model not found' } }
    assert.match((await post(url, pdf)).body.error, /ollama pull test-model/)

    const res = await post(await start('http://127.0.0.1:1'), pdf)
    assert.equal(res.status, 503)
    assert.match(res.body.error, /Start Ollama/)
  })
})

describe('Groq', () => {
  const message = (review, finish_reason = 'stop') => ({
    status: 200,
    body: { choices: [{ message: { role: 'assistant', content: JSON.stringify(review) }, finish_reason }] },
  })
  let url

  before(async () => {
    const review = createGroqReviewer({ apiKey: 'test', model: 'test-model', url: aiUrl })
    url = await listen(createApp({ review }))
  })

  test('reviews the text of a PDF', async () => {
    reply = message(REVIEW)
    assert.deepEqual((await post(url, pdf)).body, { success: true, feedback: FEEDBACK })
    assert.match(requests[0].messages[1].content, /Sample Candidate, Software Engineer/)
    // Groq's strict mode needs both of these
    const { strict, schema } = requests[0].response_format.json_schema
    assert.equal(strict, true)
    assert.equal(schema.additionalProperties, false)
    assert.deepEqual(schema.required, Object.keys(schema.properties))
  })

  test('reports failures without leaking details', () =>
    assertFailures(url, [
      [{ status: 401, body: { error: 'secret detail' } }, 500],
      [{ status: 413, body: { error: 'secret detail' } }, 413],
      [{ status: 429, body: { error: 'secret detail' } }, 503],
      [message(REVIEW, 'length'), 500],
    ]))

  test('needs an API key', () => {
    assert.throws(() => createGroqReviewer({ model: 'test-model' }), /GROQ_API_KEY/)
  })
})

describe('App', () => {
  const review = async () => REVIEW

  test('limits uploads per visitor', async () => {
    const url = await listen(createApp({ review, dailyLimit: 2, trustProxy: 1 }))
    const from = (ip) => post(url, pdf, { 'x-forwarded-for': ip })
    assert.equal((await from('203.0.113.1')).status, 200)
    assert.equal((await from('203.0.113.1')).status, 200)
    const blocked = await from('203.0.113.1')
    assert.equal(blocked.status, 429)
    assert.match(blocked.body.error, /today's upload limit/)
    assert.equal((await from('203.0.113.2')).status, 200)
  })

  test('tells visitors where resumes go', async () => {
    const url = await listen(createApp({ review, privacyNote: 'Sent to Example.' }))
    const res = await fetch(`${url}/api/config`)
    assert.deepEqual(await res.json(), { privacyNote: 'Sent to Example.' })
  })
})

describe('Claude', () => {
  const message = (review, stop_reason = 'end_turn') => ({
    status: 200,
    body: {
      id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason, stop_sequence: null,
      content: review ? [{ type: 'text', text: JSON.stringify(review) }] : [],
      usage: { input_tokens: 1, output_tokens: 1 },
    },
  })
  const apiError = (status, type) => ({ status, body: { type: 'error', error: { type, message: 'secret detail' } } })
  let url

  before(async () => {
    const client = new Anthropic({ apiKey: 'test', baseURL: aiUrl, maxRetries: 0 })
    url = await listen(createApp({ review: createClaudeReviewer({ client }) }))
  })

  test('sends PDFs whole and DOCX files as text', async () => {
    reply = message(REVIEW)
    assert.deepEqual((await post(url, pdf)).body, { success: true, feedback: FEEDBACK })
    assert.equal(requests[0].messages[0].content[0].source.data, pdf.toString('base64'))

    assert.equal((await post(url, docx)).status, 200)
    assert.equal(requests[1].messages[0].content[0].source.data, 'Sample Candidate, Software Engineer')
  })

  test('reports failures without leaking details', () =>
    assertFailures(url, [
      [apiError(401, 'authentication_error'), 500],
      [apiError(400, 'invalid_request_error'), 502],
      [apiError(429, 'rate_limit_error'), 503],
      [message(null, 'refusal'), 500],
      [message(null, 'schema_enforcement_failed'), 500],
      [message({ ...REVIEW, score: 500 }), 500],
    ]))
})

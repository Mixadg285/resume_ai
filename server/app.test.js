import Anthropic from '@anthropic-ai/sdk'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { setTimeout } from 'node:timers/promises'
import { after, before, beforeEach, describe, mock, test } from 'node:test'
import { inspect } from 'node:util'
import { createApp } from './app.js'
import { createClaude } from './providers/claude.js'
import { createGroq } from './providers/groq.js'
import { createOllama } from './providers/ollama.js'

// Runs the real app against a local stand-in for the AI providers' APIs
const REVIEW = { is_resume: true, score: 82, summary: 'Good.', strengths: ['Clear'], improvements: ['Add metrics'] }
const { score, summary, strengths, improvements } = REVIEW
const FEEDBACK = { score, summary, strengths, improvements }

// Long enough for a rewrite of the fixture to count as complete
const FILLER = 'Worked on the website with the team. '.repeat(5).trim()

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
    res.writeHead(reply.status, { 'content-type': 'application/json', ...reply.headers }).end(JSON.stringify(reply.body))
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

async function post(url, content, headers = {}, { path = 'review', improvements } = {}) {
  const form = new FormData()
  if (improvements) form.append('improvements', improvements)
  if (content) form.append('resume', new Blob([content]), 'resume')
  const res = await fetch(`${url}/api/${path}`, { method: 'POST', body: form, headers: { origin: url, ...headers } })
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
    listen(createApp({ ask: createOllama({ url, model: 'test-model' }) }))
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
    const ask = createGroq({ apiKey: 'test', model: 'test-model', url: aiUrl })
    url = await listen(createApp({ ask }))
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

  test('waits and retries when briefly over the limit', async () => {
    reply = { status: 429, headers: { 'retry-after': '1' }, body: {} }
    const result = post(url, pdf)
    await setTimeout(500)
    reply = message(REVIEW)
    assert.equal((await result).status, 200)
    assert.equal(requests.length, 2)
  })

  test('retries unfinished JSON, and keeps the resume out of the logs', async () => {
    const error = { code: 'json_validate_failed', failed_generation: 'private resume text' }
    reply = { status: 400, body: { error } }
    console.error.mock.resetCalls()
    assert.equal((await post(url, pdf)).status, 500)
    assert.equal(requests.length, 3)
    const logged = inspect(console.error.mock.calls.map((call) => call.arguments), { depth: null })
    assert.match(logged, /json_validate_failed/)
    assert.doesNotMatch(logged, /private resume text/)
  })

  test('needs an API key', () => {
    assert.throws(() => createGroq({ model: 'test-model' }), /GROQ_API_KEY/)
  })
})

describe('App', () => {
  const ask = async () => REVIEW

  test('limits uploads per visitor', async () => {
    const url = await listen(createApp({ ask, dailyLimit: 2, trustProxy: 1 }))
    const from = (ip) => post(url, pdf, { 'x-forwarded-for': ip })
    assert.equal((await from('203.0.113.1')).status, 200)
    assert.equal((await from('203.0.113.1')).status, 200)
    const blocked = await from('203.0.113.1')
    assert.equal(blocked.status, 429)
    assert.match(blocked.body.error, /today's limit/)
    assert.equal((await from('203.0.113.2')).status, 200)
  })

  test('improves a resume, blanking numbers that are not in the original', async () => {
    const entry = { title: 'Developer', subtitle: 'Acme Ltd', dates: '2023-2026', text: '', bullets: [] }
    const tasks = []
    const improved = {
      name: 'Sample Candidate',
      headline: 'Engineer with 7 years of experience',
      contact: ['[write here: email]'],
      sections: [
        {
          title: 'Experience',
          entries: [{ ...entry, bullets: ['Handled 20000 orders, 40% faster on EC2', 'Served [write here: 1000s of users]', FILLER] }],
        },
      ],
    }
    const url = await listen(
      createApp({
        ask: async (file, task) => {
          tasks.push(task)
          return improved
        },
      }),
    )
    const res = await post(url, pdf, {}, { path: 'improve', improvements: '["Add figures"]' })
    assert.equal(res.status, 200)
    assert.match(tasks[0].instruction, /Add figures/)

    const { headline, contact, sections } = res.body.resume
    assert.deepEqual(contact, ['[write here: email]', '[write here: phone number]'])
    assert.equal(headline, 'Engineer with [write here: number] years of experience')
    assert.equal(sections[0].entries[0].dates, '2023-2026')
    assert.deepEqual(sections[0].entries[0].bullets, [
      'Handled 20000 orders, [write here: number]% faster on EC2',
      'Served [write here: 1000s of users]',
      FILLER,
    ])

    for (const improvements of [undefined, 'not json', '[]', '[1]']) {
      assert.equal((await post(url, pdf, {}, { path: 'improve', improvements })).status, 400)
    }
    assert.equal(tasks.length, 1)
  })

  test('retries a rewrite that lost most of the resume, then gives up', async () => {
    const entry = { title: '', subtitle: '', dates: '', text: 'English', bullets: [] }
    const short = { name: 'A', headline: '', contact: [], sections: [{ title: 'Languages', entries: [entry] }] }
    const complete = { ...short, sections: [{ title: 'Experience', entries: [{ ...entry, text: FILLER }] }] }
    const improve = async (replies) => {
      const url = await listen(createApp({ ask: async () => structuredClone(replies.shift()) }))
      return post(url, pdf, {}, { path: 'improve', improvements: '["Add figures"]' })
    }
    assert.equal((await improve([short, complete])).body.resume.sections[0].title, 'Experience')
    const res = await improve([short, short])
    assert.equal(res.status, 502)
    assert.match(res.body.error, /couldn't finish/)
  })

  test('tells visitors where resumes go', async () => {
    const url = await listen(createApp({ ask, privacyNote: 'Sent to Example.' }))
    const res = await fetch(`${url}/api/config`)
    assert.deepEqual(await res.json(), { privacyNote: 'Sent to Example.', signIn: [] })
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
    url = await listen(createApp({ ask: createClaude({ client }) }))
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

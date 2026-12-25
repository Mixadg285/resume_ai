import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { after, before, describe, mock, test } from 'node:test'
import { testUtils } from 'better-auth/plugins'
import { createApp } from './app.js'
import { createAuth } from './auth.js'
import { migrate, openDatabase } from './database.js'
import { createResumes } from './resumes.js'

// Runs the real app with a real Postgres in memory. Only the AI and GitHub are stand-ins.
const FEEDBACK = { score: 82, summary: 'Good.\0', strengths: ['Clear'], improvements: ['Add metrics'] }
const FILLER = 'Worked on the website with the team. '.repeat(5).trim()
const entry = { title: '', subtitle: '', dates: '', text: FILLER, bullets: [] }
const IMPROVED = {
  name: 'Sample Candidate',
  headline: '',
  contact: ['a@example.com', '555 010 0000'],
  sections: [{ title: 'Experience', entries: [entry] }],
}
const pdf = await readFile(new URL('./fixtures/resume.pdf', import.meta.url))
const servers = []
let db, auth, helpers, url, asked

const ask = async (file, task) => {
  asked.push({ file, task })
  return structuredClone(task.name === 'review' ? { is_resume: true, ...FEEDBACK } : IMPROVED)
}

async function listen(options = {}) {
  const accounts = { auth, signIn: ['github'], resumes: createResumes(db) }
  const server = http.createServer(createApp({ ask, accounts, trustProxy: 1, ...options }))
  servers.push(server)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${server.address().port}`
}

async function signIn(name) {
  const user = await helpers.saveUser(helpers.createUser({ name, email: `${name}@example.com` }))
  return { id: user.id, cookie: (await helpers.getAuthHeaders({ userId: user.id })).get('cookie') }
}

async function call(method, path, { user, body, base = url, headers } = {}) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      origin: base,
      ...(user && { cookie: user.cookie }),
      ...(body && !(body instanceof FormData) && { 'content-type': 'application/json' }),
      ...headers,
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json() }
}

function review(options) {
  const form = new FormData()
  form.append('resume', new Blob([pdf]), 'résumé.pdf')
  return call('POST', '/review', { ...options, body: form })
}

before(async () => {
  mock.method(console, 'error', () => {})
  db = await openDatabase(undefined, 'memory://')
  auth = await createAuth({
    db,
    secret: 'test-secret-that-is-at-least-32-characters',
    url: 'http://localhost:5173',
    providers: { github: { clientId: 'test-id', clientSecret: 'test-secret' } },
    plugins: [testUtils()],
  })
  await migrate(db)
  await migrate(db) // Restarting the server must be harmless
  helpers = (await auth.$context).test
  asked = []
  url = await listen()
})
after(async () => {
  for (const server of servers) {
    server.close()
    server.closeAllConnections()
  }
  await db.destroy()
})

describe('Accounts', () => {
  test('saves nothing for guests', async () => {
    const res = await review()
    assert.equal(res.status, 200)
    assert.equal(res.body.id, undefined)
    assert.deepEqual(await db.selectFrom('resume').select('id').execute(), [])
    assert.equal((await call('GET', '/resumes')).status, 401)
  })

  test('saves, improves, lists and deletes a resume', async () => {
    const user = await signIn('ada')
    const { id } = (await review({ user })).body
    asked = []

    const improved = await call('POST', `/resumes/${id}/improve`, { user })
    assert.deepEqual(improved.body, { success: true, resume: IMPROVED })
    assert.match(asked[0].file, /Sample Candidate, Software Engineer/)
    assert.match(asked[0].task.instruction, /Add metrics/)

    const answers = { '.contact.0:1': 'ada@example.com' }
    assert.equal((await call('PUT', `/resumes/${id}/answers`, { user, body: answers })).status, 200)
    for (const body of [{ a: 1 }, { a: 'x'.repeat(1001) }, ['x', 1]]) {
      assert.equal((await call('PUT', `/resumes/${id}/answers`, { user, body })).status, 400)
    }

    const { resume } = (await call('GET', `/resumes/${id}`, { user })).body
    assert.equal(resume.fileName, 'résumé.pdf')
    assert.deepEqual(resume.feedback, { ...FEEDBACK, summary: 'Good.' })
    assert.deepEqual(resume.improved, IMPROVED)
    assert.deepEqual(resume.answers, answers)
    assert.equal(resume.sourceText, undefined)

    const { resumes } = (await call('GET', '/resumes', { user })).body
    assert.deepEqual(resumes, [{ id, fileName: 'résumé.pdf', score: 82, createdAt: resume.createdAt, isImproved: true }])

    assert.equal((await call('DELETE', `/resumes/${id}`, { user })).status, 200)
    assert.equal((await call('GET', `/resumes/${id}`, { user })).status, 404)
  })

  test("keeps people out of each other's resumes", async () => {
    const owner = await signIn('grace')
    const other = await signIn('mallory')
    const { id } = (await review({ user: owner })).body
    for (const user of [other, undefined]) {
      const status = user ? 404 : 401
      assert.equal((await call('GET', `/resumes/${id}`, { user })).status, status)
      assert.equal((await call('POST', `/resumes/${id}/improve`, { user })).status, status)
      assert.equal((await call('PUT', `/resumes/${id}/answers`, { user, body: {} })).status, status)
      assert.equal((await call('DELETE', `/resumes/${id}`, { user })).status, status)
    }
    assert.deepEqual((await call('GET', '/resumes', { user: other })).body.resumes, [])
    assert.equal((await call('GET', '/resumes/not-an-id', { user: owner })).status, 404)

    const headers = { origin: 'https://other.example' }
    assert.equal((await call('DELETE', `/resumes/${id}`, { user: owner, headers })).status, 403)
    assert.equal((await call('GET', `/resumes/${id}`, { user: owner })).status, 200)
  })

  test('gives signed-in people their own, higher limit', async () => {
    const base = await listen({ dailyLimit: 2, guestLimit: 1 })
    const user = await signIn('linus')
    assert.equal((await review({ base })).status, 200)
    assert.match((await review({ base })).body.error, /Sign in for more/)
    assert.equal((await review({ base, user })).status, 200)
    const { id } = (await review({ base, user })).body
    assert.match((await call('POST', `/resumes/${id}/improve`, { base, user })).body.error, /today's limit/)
  })

  test('still shows the review if it cannot be saved', async () => {
    const resumes = { add: () => Promise.reject(new Error('database is down')) }
    const base = await listen({ accounts: { auth, signIn: ['github'], resumes } })
    const res = await review({ base, user: await signIn('ken') })
    assert.equal(res.status, 200)
    assert.equal(res.body.feedback.score, 82)
  })

  test('signs in with GitHub, then deletes the account and everything in it', async (t) => {
    const realFetch = globalThis.fetch
    const github = {
      'https://github.com/login/oauth/access_token': { access_token: 'github-token', token_type: 'bearer', scope: '' },
      'https://api.github.com/user': { id: 42, login: 'octo', name: 'Octo Cat', email: 'octo@example.com' },
      'https://api.github.com/user/emails': [{ email: 'octo@example.com', primary: true, verified: true }],
    }
    t.mock.method(globalThis, 'fetch', async (input, options) => {
      const reply = github[String(input?.url ?? input)]
      return reply ? Response.json(reply) : realFetch(input, options)
    })
    const cookies = (res) => res.headers.getSetCookie().map((cookie) => cookie.split(';')[0]).join('; ')
    const origin = 'http://localhost:5173'

    const start = await fetch(`${url}/api/auth/sign-in/social`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify({ provider: 'github', callbackURL: '/dashboard' }),
    })
    const target = new URL((await start.json()).url)
    assert.equal(target.host, 'github.com')
    assert.equal(target.searchParams.get('redirect_uri'), `${origin}/api/auth/callback/github`)

    const callback = await fetch(
      `${url}/api/auth/callback/github?code=test&state=${target.searchParams.get('state')}`,
      { headers: { cookie: cookies(start) }, redirect: 'manual' },
    )
    assert.equal(callback.status, 302)
    assert.match(callback.headers.get('location'), /\/dashboard$/)

    const user = { cookie: cookies(callback) }
    assert.ok((await review({ user })).body.id)
    const [account] = await db.selectFrom('account').selectAll().where('accountId', '=', '42').execute()
    assert.notEqual(account.accessToken, 'github-token')

    const removed = await fetch(`${url}/api/auth/delete-user`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, cookie: user.cookie },
      body: '{}',
    })
    assert.equal(removed.status, 200)
    for (const [table, column] of [['resume', 'user_id'], ['session', 'userId'], ['account', 'userId']]) {
      const rows = await db.selectFrom(table).selectAll().where(column, '=', account.userId).execute()
      assert.deepEqual(rows, [], table)
    }
    assert.equal((await call('GET', '/resumes', { user })).status, 401)
  })
})

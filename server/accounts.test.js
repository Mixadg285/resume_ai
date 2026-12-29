import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import http from 'node:http'
import { after, before, describe, mock, test } from 'node:test'
import { testUtils } from 'better-auth/plugins'
import { createApp } from './app.js'
import { createApplications } from './applications.js'
import { createAuth } from './auth.js'
import { migrate, openDatabase } from './database.js'
import { createResumes } from './resumes.js'
import { findAddedTerms } from './tasks/match.js'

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
const JOB_AD = `Acme is hiring a Senior Developer. ${'You will build websites with React and Kubernetes. '.repeat(3)}`
const MATCH = {
  is_job_ad: true,
  company: 'Acme',
  role: 'Senior Developer',
  requirements: [
    { requirement: 'Software engineering', status: 'met', evidence: 'software  engineer' },
    { requirement: 'Websites', status: 'met', evidence: 'Built 40 websites' },
    { requirement: 'Strong TypeScript experience', status: 'met', evidence: 'Sample Candidate' },
    { requirement: 'Kubernetes', status: 'missing', evidence: 'Kubernetes' },
  ],
  keywords: ['websites', 'Sample Candidate', 'GraphQL'],
}
const TAILORED = {
  ...IMPROVED,
  sections: [
    { title: 'Summary', entries: [{ ...entry, text: 'Engineer for [write here: number] years.' }] },
    ...IMPROVED.sections,
  ],
}
const pdf = await readFile(new URL('./fixtures/resume.pdf', import.meta.url))
const servers = []
const emails = []
let db, auth, helpers, url, asked

const ask = async (file, task) => {
  asked.push({ file, task })
  return structuredClone({ review: { is_resume: true, ...FEEDBACK }, match: MATCH, resume: { ...IMPROVED, summary: 'Engineer for 9 years.' } }[task.name])
}

async function listen(options = {}) {
  const accounts = { auth, signIn: ['github'], resumes: createResumes(db), applications: createApplications(db) }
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
    sendEmail: async (email) => void emails.push(email),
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
    assert.deepEqual(improved.body.resume.sections, IMPROVED.sections)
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
    assert.deepEqual(resume.improved, improved.body.resume)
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

  test('matches a job, tailors the resume and tracks the application', async () => {
    const user = await signIn('barbara')
    const resumeId = (await review({ user })).body.id
    const { id } = (await call('POST', '/applications/match', { user, body: { resumeId, jobAd: JOB_AD } })).body
    const get = async () => (await call('GET', `/applications/${id}`, { user })).body.application

    const { match, ...details } = await get()
    assert.equal(details.company, 'Acme')
    assert.equal(details.resumeName, 'résumé.pdf')
    // Quotes must be in the resume, and keywords in the ad but not the resume
    assert.deepEqual(match.requirements.map(({ evidence }) => evidence), ['software  engineer', '', 'Sample Candidate', ''])
    assert.deepEqual(match.requirements.map(({ status }) => status), ['met', 'partly', 'partly', 'missing'])
    assert.deepEqual(match.keywords, ['websites'])

    asked = []
    const { tailored } = (await call('POST', `/applications/${id}/tailor`, { user })).body
    assert.deepEqual(tailored, { resume: TAILORED, addedTerms: [] })
    assert.match(asked[0].task.instruction, /Do not claim or hint at them anywhere:\n- Kubernetes/)
    assert.equal((await call('PUT', `/applications/${id}/answers`, { user, body: { a: 'b' } })).status, 200)

    const changes = { status: 'applied', appliedOn: '2026-12-25', notes: 'Spoke to Sam' }
    assert.equal((await call('PATCH', `/applications/${id}`, { user, body: changes })).status, 200)
    for (const body of [{}, { status: 'other' }, { appliedOn: 'today' }, { user_id: 'x' }, { role: '' }]) {
      assert.equal((await call('PATCH', `/applications/${id}`, { user, body })).status, 400)
    }
    const [listed] = (await call('GET', '/applications', { user })).body.applications
    assert.deepEqual(listed.requirements, { met: 1, total: 4 })
    assert.equal(listed.appliedOn, '2026-12-25')
    assert.equal(listed.isTailored, true)

    // Deleting the resume keeps the application, but it can't be tailored again
    await call('DELETE', `/resumes/${resumeId}`, { user })
    const kept = await get()
    assert.equal(kept.resumeId, null)
    assert.deepEqual(kept.tailored.resume, TAILORED)
    assert.deepEqual(kept.answers, { a: 'b' })
    assert.equal((await call('POST', `/applications/${id}/tailor`, { user })).status, 404)

    assert.equal((await call('DELETE', `/applications/${id}`, { user })).status, 200)
    assert.equal((await call('GET', `/applications/${id}`, { user })).status, 404)
  })

  test('tells the AI about facts added in the blanks', async () => {
    const user = await signIn('margaret')
    const { id: resumeId } = (await review({ user })).body
    await call('POST', `/resumes/${resumeId}/improve`, { user })
    const bullets = ['Served [write here: users]']
    const improved = { ...IMPROVED, sections: [{ title: 'Experience', entries: [{ ...entry, bullets }] }] }
    await createResumes(db).saveImproved(user.id, resumeId, improved)
    await call('PUT', `/resumes/${resumeId}/answers`, {
      user,
      body: { '.sections.0.entries.0.bullets.0:1': '900 users' },
    })
    asked = []
    await call('POST', '/applications/match', { user, body: { resumeId, jobAd: JOB_AD } })
    assert.match(asked[0].file, /Added by the candidate:\nServed 900 users$/)
  })

  test('tracks applications without a job ad, and keeps them private', async () => {
    const owner = await signIn('edsger')
    const other = await signIn('eve')
    const body = { company: 'Example Ltd', role: 'Tester' }
    const { id } = (await call('POST', '/applications', { user: owner, body })).body
    assert.equal((await call('POST', '/applications', { user: owner, body: { company: ' ', role: 'x' } })).status, 400)
    assert.equal((await call('POST', `/applications/${id}/tailor`, { user: owner })).status, 404)

    for (const [method, path, data] of [
      ['GET', ''],
      ['PATCH', '', { notes: 'x' }],
      ['POST', '/tailor'],
      ['PUT', '/answers', {}],
      ['DELETE', ''],
    ]) {
      assert.equal((await call(method, `/applications/${id}${path}`, { user: other, body: data })).status, 404)
      assert.equal((await call(method, `/applications/${id}${path}`, { body: data })).status, 401)
    }
    const resumeId = (await review({ user: owner })).body.id
    assert.equal((await call('POST', '/applications/match', { user: other, body: { resumeId, jobAd: JOB_AD } })).status, 404)
    assert.equal((await call('POST', '/applications/match', { user: owner, body: { resumeId, jobAd: 'short' } })).status, 400)
  })

  test('spots names that a tailored resume took from the job ad', () => {
    const ad = 'We use React, Kubernetes, C# and AWS. Experience with GraphQL is a plus. Build things in Go.'
    const tailored = { text: 'Experience with react, kubernetes and C#. [write here: AWS]', bullets: ['Build things'] }
    assert.deepEqual(findAddedTerms(tailored, 'Used React daily.', ad), ['Kubernetes', 'C#'])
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

  test('signs up with an email address, which must be confirmed, and resets the password', async () => {
    const origin = 'http://localhost:5173'
    const post = async (path, body) => {
      const res = await fetch(`${url}/api/auth${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin },
        body: JSON.stringify(body),
      })
      return { status: res.status, body: await res.json(), cookie: res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') }
    }
    const open = (link) => fetch(link.replace(origin, url), { redirect: 'manual' })
    const email = 'new@example.com'
    const signUp = { name: 'New Person', email, password: 'first-password', callbackURL: '/sign-in' }
    emails.length = 0

    assert.equal((await post('/sign-up/email', { ...signUp, password: 'short' })).body.code, 'PASSWORD_TOO_SHORT')
    const created = await post('/sign-up/email', signUp)
    assert.equal(created.status, 200)
    assert.equal(created.cookie, '')
    const early = await post('/sign-in/email', { email, password: signUp.password })
    assert.equal(early.body.code, 'EMAIL_NOT_VERIFIED')
    assert.deepEqual(emails.map(({ to, subject }) => [to, subject]), Array(2).fill([email, 'Confirm your email address']))

    const confirmed = await open(emails[0].url)
    assert.equal(confirmed.headers.get('location'), '/sign-in')
    const user = { cookie: confirmed.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') }
    assert.equal((await call('GET', '/resumes', { user })).status, 200)
    assert.match((await open(emails[0].url.replace('token=', 'token=x'))).headers.get('location'), /^\/sign-in\?error=/)

    // Signing up again must look the same from outside, and must not change the password
    const again = await post('/sign-up/email', { ...signUp, password: 'other-password' })
    assert.deepEqual([again.status, Object.keys(again.body)], [created.status, Object.keys(created.body)])
    assert.equal(emails.at(-1).subject, 'You already have an account')
    assert.equal((await post('/sign-in/email', { email, password: 'other-password' })).status, 401)

    const sent = emails.length
    assert.equal((await post('/request-password-reset', { email: 'nobody@example.com', redirectTo: '/reset-password' })).status, 200)
    assert.equal(emails.length, sent)
    await post('/request-password-reset', { email, redirectTo: '/reset-password' })
    const token = new URL((await open(emails.at(-1).url)).headers.get('location'), origin).searchParams.get('token')
    assert.equal((await post('/reset-password', { newPassword: 'second-password', token })).status, 200)
    assert.equal((await post('/reset-password', { newPassword: 'third-password', token })).status, 400)
    assert.equal((await call('GET', '/resumes', { user })).status, 401)
    assert.equal((await post('/sign-in/email', { email, password: signUp.password })).status, 401)
    assert.equal((await post('/sign-in/email', { email, password: 'second-password' })).status, 200)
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
    assert.ok((await call('POST', '/applications', { user, body: { company: 'A', role: 'B' } })).body.id)
    const [account] = await db.selectFrom('account').selectAll().where('accountId', '=', '42').execute()
    assert.notEqual(account.accessToken, 'github-token')

    const removed = await fetch(`${url}/api/auth/delete-user`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin, cookie: user.cookie },
      body: '{}',
    })
    assert.equal(removed.status, 200)
    for (const [table, column] of [['resume', 'user_id'], ['application', 'user_id'], ['session', 'userId'], ['account', 'userId']]) {
      const rows = await db.selectFrom(table).selectAll().where(column, '=', account.userId).execute()
      assert.deepEqual(rows, [], table)
    }
    assert.equal((await call('GET', '/resumes', { user })).status, 401)
  })
})

import { createApp } from './app.js'
import { createApplications } from './applications.js'
import { createAuth } from './auth.js'
import { migrate, openDatabase } from './database.js'
import { createBrevo, printEmail } from './email.js'
import { createClaude } from './providers/claude.js'
import { createGroq } from './providers/groq.js'
import { createOllama } from './providers/ollama.js'
import { createResumes } from './resumes.js'

const { env } = process

const providers = {
  ollama: () => ({
    ask: createOllama({
      url: env.OLLAMA_URL || 'http://127.0.0.1:11434',
      model: env.OLLAMA_MODEL || 'qwen3:4b-instruct',
    }),
    privacyNote: "Your resume is read by an AI model on this site's own computer.",
  }),
  groq: () => ({
    ask: createGroq({ apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL || 'openai/gpt-oss-120b' }),
    privacyNote:
      "Your resume is sent to Groq, an AI provider in the US. Groq may keep it for up to 30 days if it needs to fix a fault or investigate abuse.",
  }),
  claude: () => ({
    ask: createClaude(),
    privacyNote:
      "Your resume is sent to Anthropic, an AI provider. Anthropic may keep it for up to 30 days.",
  }),
}

const name = env.REVIEWER || 'ollama'
if (!Object.hasOwn(providers, name)) {
  throw new Error(`REVIEWER must be one of ${Object.keys(providers).join(', ')}, not "${name}"`)
}

const port = Number(env.PORT) || 3001
const host = env.HOST || '127.0.0.1'
const accounts = await createAccounts()
const app = createApp({
  ...providers[name](),
  accounts,
  dailyLimit: Number(env.DAILY_LIMIT) || undefined,
  guestLimit: Number(env.GUEST_DAILY_LIMIT) || undefined,
  trustProxy: Number(env.TRUST_PROXY) || 0,
})

app.listen(port, host, (error) => {
  if (error) throw error
  console.log(`Backend listening on http://${host}:${port}, using ${name}`)
  console.log(accounts ? `Sign-in: ${accounts.signIn.join(', ')}` : 'Sign-in is off. See "Accounts" in README.md.')
})

/** Accounts are on once Google, GitHub or email sign-in is set up. */
async function createAccounts() {
  const signInProviders = {}
  for (const provider of ['google', 'github']) {
    const prefix = provider.toUpperCase()
    const clientId = env[`${prefix}_CLIENT_ID`]
    const clientSecret = env[`${prefix}_CLIENT_SECRET`]
    if (!clientId && !clientSecret) continue
    if (!clientId || !clientSecret) throw new Error(`Set both ${prefix}_CLIENT_ID and ${prefix}_CLIENT_SECRET`)
    signInProviders[provider] = { clientId, clientSecret }
  }
  const { BREVO_API_KEY: apiKey, EMAIL_FROM: from } = env
  if (!apiKey !== !from) throw new Error('Set both BREVO_API_KEY and EMAIL_FROM')
  if (Object.keys(signInProviders).length === 0 && !apiKey) return undefined

  // On your own computer, email sign-up works without Brevo. A public server must really send them.
  const sendEmail = apiKey ? createBrevo({ apiKey, from }) : host === '127.0.0.1' ? printEmail : undefined
  const signIn = [...Object.keys(signInProviders), ...(sendEmail ? ['email'] : [])]

  const secret = env.BETTER_AUTH_SECRET
  if (!secret || secret.length < 32) throw new Error('Set BETTER_AUTH_SECRET to at least 32 random characters')
  // Hosts such as Render erase local files, so a local database would lose everyone's data
  if (!env.DATABASE_URL && host !== '127.0.0.1') throw new Error('Set DATABASE_URL to use accounts on a public server')

  const db = await openDatabase(env.DATABASE_URL)
  // Render sets RENDER_EXTERNAL_URL
  const url = env.BETTER_AUTH_URL || env.RENDER_EXTERNAL_URL || 'http://localhost:5173'
  const auth = await createAuth({ db, secret, url, providers: signInProviders, sendEmail })
  await migrate(db)
  return { auth, signIn, resumes: createResumes(db), applications: createApplications(db) }
}

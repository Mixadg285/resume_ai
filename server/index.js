import { createApp } from './app.js'
import { createClaude } from './providers/claude.js'
import { createGroq } from './providers/groq.js'
import { createOllama } from './providers/ollama.js'

const { env } = process

const providers = {
  ollama: () => ({
    ask: createOllama({
      url: env.OLLAMA_URL || 'http://127.0.0.1:11434',
      model: env.OLLAMA_MODEL || 'qwen3:4b-instruct',
    }),
    privacyNote: "Your resume is read by an AI model on this site's own computer, and we don't save it.",
  }),
  groq: () => ({
    ask: createGroq({ apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL || 'openai/gpt-oss-120b' }),
    privacyNote:
      "Your resume is sent to Groq, an AI provider in the US. We don't save it. Groq may keep it for up to 30 days if it needs to fix a fault or investigate abuse.",
  }),
  claude: () => ({
    ask: createClaude(),
    privacyNote:
      "Your resume is sent to Anthropic, an AI provider. We don't save it. Anthropic may keep it for up to 30 days.",
  }),
}

const name = env.REVIEWER || 'ollama'
if (!Object.hasOwn(providers, name)) {
  throw new Error(`REVIEWER must be one of ${Object.keys(providers).join(', ')}, not "${name}"`)
}

const port = Number(env.PORT) || 3001
const host = env.HOST || '127.0.0.1'
const app = createApp({
  ...providers[name](),
  dailyLimit: Number(env.DAILY_LIMIT) || undefined,
  trustProxy: Number(env.TRUST_PROXY) || 0,
})

app.listen(port, host, (error) => {
  if (error) throw error
  console.log(`Backend listening on http://${host}:${port}, using ${name}`)
})

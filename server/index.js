import { createApp } from './app.js'
import { createClaudeReviewer } from './reviewers/claude.js'
import { createGroqReviewer } from './reviewers/groq.js'
import { createOllamaReviewer } from './reviewers/ollama.js'

const { env } = process

const reviewers = {
  ollama: () => ({
    review: createOllamaReviewer({
      url: env.OLLAMA_URL || 'http://127.0.0.1:11434',
      model: env.OLLAMA_MODEL || 'qwen3:4b-instruct',
    }),
    privacyNote: "Your resume is reviewed by an AI model on this site's own computer, and we don't save it.",
  }),
  groq: () => ({
    review: createGroqReviewer({ apiKey: env.GROQ_API_KEY, model: env.GROQ_MODEL || 'openai/gpt-oss-120b' }),
    privacyNote:
      "Your resume is sent to Groq, an AI provider in the US, for review. We don't save it. Groq may keep it for up to 30 days if it needs to fix a fault or investigate abuse.",
  }),
  claude: () => ({
    review: createClaudeReviewer(),
    privacyNote:
      "Your resume is sent to Anthropic, an AI provider, for review. We don't save it. Anthropic may keep it for up to 30 days.",
  }),
}

const name = env.REVIEWER || 'ollama'
if (!Object.hasOwn(reviewers, name)) {
  throw new Error(`REVIEWER must be one of ${Object.keys(reviewers).join(', ')}, not "${name}"`)
}

const port = Number(env.PORT) || 3001
const host = env.HOST || '127.0.0.1'
const app = createApp({
  ...reviewers[name](),
  dailyLimit: Number(env.DAILY_LIMIT) || undefined,
  trustProxy: Number(env.TRUST_PROXY) || 0,
})

app.listen(port, host, (error) => {
  if (error) throw error
  console.log(`Backend listening on http://${host}:${port}, using ${name}`)
})

import { z } from 'zod'
import { readText } from '../document.js'
import { HttpError } from '../errors.js'
import { instruction, Review, SYSTEM } from './shared.js'

// The resume, instructions and reply must all fit in the context window
const CONTEXT_TOKENS = 8192
const MAX_REPLY_TOKENS = 2048
const MAX_TEXT_LENGTH = 20_000

const schema = z.toJSONSchema(Review)
// `format` only constrains the reply, so the model must also be shown the schema
const system = `${SYSTEM}\n\nReply with JSON that matches this schema:\n${JSON.stringify(schema)}`

export function createOllamaReviewer({ url, model }) {
  return async function review(buffer) {
    const text = await readText(buffer, MAX_TEXT_LENGTH)

    let response
    try {
      response = await fetch(new URL('/api/chat', url), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: false,
          think: false,
          truncate: false, // Fail rather than silently drop part of the resume
          format: schema,
          options: { num_ctx: CONTEXT_TOKENS, num_predict: MAX_REPLY_TOKENS, temperature: 0 },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: `<document>\n${text}\n</document>\n\n${instruction()}` },
          ],
        }),
        signal: AbortSignal.timeout(180_000),
      })
    } catch (cause) {
      if (cause.name === 'TimeoutError') {
        throw new HttpError(504, 'The review took too long. Please try again.', { cause })
      }
      throw new HttpError(503, "The reviewer isn't running. Start Ollama and try again.", { cause })
    }

    if (response.status === 404) {
      throw new HttpError(503, `The AI model isn't installed. Run "ollama pull ${model}" and try again.`)
    }
    if (!response.ok) throw new Error(`Ollama responded with ${response.status}: ${await response.text()}`)

    const { message, done_reason } = await response.json()
    if (done_reason !== 'stop') throw new Error(`No usable review: done_reason=${done_reason}`)
    return Review.parse(JSON.parse(message.content))
  }
}

import { z } from 'zod'
import { readText } from '../document.js'
import { HttpError } from '../errors.js'
import { instruction, Review, SYSTEM } from './shared.js'

// The free plan allows 8,000 tokens a minute, so one review must fit well within that
const MAX_REPLY_TOKENS = 3000
const MAX_TEXT_LENGTH = 12_000

const schema = z.toJSONSchema(Review)
delete schema.$schema // Not part of what Groq documents as supported

export function createGroqReviewer({ apiKey, model, url = 'https://api.groq.com' }) {
  if (!apiKey) throw new Error('Set GROQ_API_KEY to use Groq')

  return async function review(buffer) {
    const text = await readText(buffer, MAX_TEXT_LENGTH)

    let response
    try {
      response = await fetch(new URL('/openai/v1/chat/completions', url), {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          max_completion_tokens: MAX_REPLY_TOKENS,
          reasoning_effort: 'low', // Reasoning counts towards the token limits
          response_format: { type: 'json_schema', json_schema: { name: 'review', strict: true, schema } },
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: `<document>\n${text}\n</document>\n\n${instruction()}` },
          ],
        }),
        signal: AbortSignal.timeout(60_000),
      })
    } catch (cause) {
      throw new HttpError(503, "We couldn't reach the reviewer. Please try again in a minute.", { cause })
    }

    if (response.status === 429) {
      throw new HttpError(503, 'The free review limit has been reached. Please try again later.', {
        cause: await response.text(),
      })
    }
    if (response.status === 413) throw new HttpError(413, 'This document is too long to review.')
    if (!response.ok) throw new Error(`Groq responded with ${response.status}: ${await response.text()}`)

    const { choices } = await response.json()
    const { message, finish_reason } = choices[0]
    if (finish_reason !== 'stop') throw new Error(`No usable review: finish_reason=${finish_reason}`)
    return Review.parse(JSON.parse(message.content))
  }
}

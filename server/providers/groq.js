import { setTimeout } from 'node:timers/promises'
import { z } from 'zod'
import { readText } from '../document.js'
import { HttpError } from '../errors.js'

// The free plan allows 8,000 tokens a minute, so one request must fit within that
const MAX_TEXT_LENGTH = 12_000

// The free plan is often over its limit for a few seconds, so wait up to this long in total
const MAX_WAIT_SECONDS = 45
// Groq sometimes fails to finish its JSON, which usually works the next time
const MAX_JSON_RETRIES = 2

export function createGroq({ apiKey, model, url = 'https://api.groq.com' }) {
  if (!apiKey) throw new Error('Set GROQ_API_KEY to use Groq')

  return async function ask(file, { name, schema: zodSchema, system, instruction, maxReplyTokens, effort }) {
    const text = await readText(file, MAX_TEXT_LENGTH)
    const schema = z.toJSONSchema(zodSchema)
    delete schema.$schema // Not part of what Groq documents as supported

    const send = () =>
      fetch(new URL('/openai/v1/chat/completions', url), {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          max_completion_tokens: maxReplyTokens,
          reasoning_effort: effort, // Reasoning counts towards the token limits
          response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: `<document>\n${text}\n</document>\n\n${instruction}` },
          ],
        }),
        signal: AbortSignal.timeout(60_000),
      })

    let response, error
    let jsonFailures = 0
    const giveUpAt = Date.now() + MAX_WAIT_SECONDS * 1000
    while (true) {
      try {
        response = await send()
        if (response.ok) break
        ;({ error } = await response.json())
      } catch (cause) {
        throw new HttpError(503, "We couldn't reach the AI. Please try again in a minute.", { cause })
      }

      if (response.status === 429) {
        // The time Groq gives can be slightly too short, so add a second
        const wait = (Number(response.headers.get('retry-after') ?? Infinity) + 1) * 1000
        if (Date.now() + wait > giveUpAt) break
        await setTimeout(wait)
      } else if (error?.code !== 'json_validate_failed' || ++jsonFailures > MAX_JSON_RETRIES) {
        break
      }
    }

    if (response.status === 429) {
      throw new HttpError(503, 'The site has reached its free AI limit. Please try again in a few minutes.')
    }
    if (response.status === 413) throw new HttpError(413, 'This document is too long.')
    // Log only the code: the rest of the error can contain the resume
    if (!response.ok) throw new Error(`Groq responded with ${response.status} (${error?.code})`)

    const { choices } = await response.json()
    const { message, finish_reason } = choices[0]
    if (finish_reason !== 'stop') throw new Error(`No usable reply: finish_reason=${finish_reason}`)
    return zodSchema.parse(JSON.parse(message.content))
  }
}

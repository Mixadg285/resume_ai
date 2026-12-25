import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { detectType, readText } from '../document.js'
import { HttpError } from '../errors.js'

const MAX_TEXT_LENGTH = 100_000

export function createClaude({ client = new Anthropic({ timeout: 120_000 }) } = {}) {
  return async function ask(file, { schema, system, instruction }) {
    const document = { type: 'document', source: await toSource(file) }

    let response
    try {
      response = await client.beta.messages.parse({
        model: 'claude-opus-5-6',
        max_tokens: 16000,
        // If a safety classifier wrongly declines a resume, retry on another model
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: betaZodOutputFormat(schema) },
        system,
        messages: [{ role: 'user', content: [document, { type: 'text', text: instruction }] }],
      })
    } catch (cause) {
      if (cause instanceof Anthropic.BadRequestError) {
        throw new HttpError(502, "We couldn't process this file. It may be damaged or password-protected.", { cause })
      }
      if (cause instanceof Anthropic.RateLimitError) {
        throw new HttpError(503, 'The AI is busy. Please try again in a minute.', { cause })
      }
      throw cause
    }

    if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
      throw new Error(`No usable reply: stop_reason=${response.stop_reason}`)
    }
    return response.parsed_output
  }
}

// Claude reads PDFs directly, including their layout and scanned pages
async function toSource(file) {
  return typeof file !== 'string' && detectType(file) === 'pdf'
    ? { type: 'base64', media_type: 'application/pdf', data: file.toString('base64') }
    : { type: 'text', media_type: 'text/plain', data: await readText(file, MAX_TEXT_LENGTH) }
}

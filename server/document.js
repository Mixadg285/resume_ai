import mammoth from 'mammoth'
import { extractText } from 'unpdf'
import { HttpError } from './errors.js'

/** Identifies an upload by its contents, since its name and MIME type come from the client. */
export function detectType(buffer) {
  if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf'
  // DOCX files are ZIP archives
  if (buffer.subarray(0, 4).toString('latin1') === 'PK\x03\x04') return 'docx'
  throw new HttpError(415, 'Please upload a PDF or DOCX file.')
}

/** Extracts the text of a PDF or DOCX, rejecting files with none or too much. Also accepts text that was already extracted. */
export async function readText(document, maxLength) {
  const text = (typeof document === 'string' ? document : await extract(document)).trim()
  if (!text) throw new HttpError(422, "We couldn't find any text in this file. Scanned documents aren't supported.")
  if (text.length > maxLength) throw new HttpError(413, 'This document is too long to review.')
  return text
}

async function extract(buffer) {
  const type = detectType(buffer)
  try {
    return type === 'pdf' ? await readPdf(buffer) : (await mammoth.extractRawText({ buffer })).value
  } catch (cause) {
    throw new HttpError(422, "We couldn't read this file. It may be damaged or password-protected.", { cause })
  }
}

async function readPdf(buffer) {
  const { text } = await extractText(new Uint8Array(buffer))
  return text.join('\n\n')
}

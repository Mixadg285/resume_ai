import express from 'express'
import { rateLimit } from 'express-rate-limit'
import multer from 'multer'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { HttpError } from './errors.js'
import { improveResume } from './tasks/improve.js'
import { reviewResume } from './tasks/review.js'

const MAX_FILE_MB = 5
const Improvements = z.array(z.string().max(1000)).min(1).max(10)
const FRONTEND = fileURLToPath(new URL('../dist', import.meta.url))

/**
 * @param {object} options
 * @param {(file: Buffer, task: object) => Promise<object>} options.ask Asks an AI provider to do a task with a file
 * @param {string} options.privacyNote Tells visitors where their resume goes
 * @param {number} [options.dailyLimit] AI requests allowed per visitor per day. No limit if unset
 * @param {number} [options.trustProxy] Number of proxies in front of the app, to find visitors' IP addresses
 */
export function createApp({ ask, privacyNote, dailyLimit, trustProxy = 0 }) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', trustProxy)

  app.get('/api/config', (req, res) => {
    res.json({ privacyNote })
  })

  // Files stay in memory and are never written to disk
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1, fieldSize: 20 * 1024 },
  })

  const receiveFile = [requireSameOrigin, limitRequests(dailyLimit), upload.single('resume'), requireFile]

  app.post('/api/review', receiveFile, async (req, res) => {
    res.json({ success: true, feedback: await reviewResume(ask, req.file.buffer) })
  })

  app.post('/api/improve', receiveFile, async (req, res) => {
    const improvements = parseImprovements(req.body.improvements)
    res.json({ success: true, resume: await improveResume(ask, req.file.buffer, improvements) })
  })

  // The built frontend, present after `npm run build`
  app.use(express.static(FRONTEND))

  // Express recognises error handlers by their four parameters
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const { status, message } = toClientError(err)
    if (status >= 500) console.error(err)
    res.status(status).json({ success: false, error: message })
  })

  return app
}

function requireFile(req, res, next) {
  if (!req.file) throw new HttpError(400, 'Please choose a file to upload.')
  next()
}

function parseImprovements(json) {
  try {
    return Improvements.parse(JSON.parse(json))
  } catch (cause) {
    throw new HttpError(400, 'The list of improvements was not valid.', { cause })
  }
}

// Stops other websites from using up AI requests through their visitors' browsers
function requireSameOrigin(req, res, next) {
  const { origin, host } = req.headers
  if (origin && origin !== `http://${host}` && origin !== `https://${host}`) {
    throw new HttpError(403, 'Origin not allowed.')
  }
  next()
}

// Counts are kept in memory, so they reset when the server restarts
function limitRequests(dailyLimit) {
  if (!dailyLimit) return (req, res, next) => next()
  return rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: dailyLimit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: () => {
      throw new HttpError(429, "You've reached today's limit. Please come back tomorrow.")
    },
  })
}

function toClientError(err) {
  if (err instanceof HttpError) return err
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? { status: 413, message: `Please upload a file smaller than ${MAX_FILE_MB} MB.` }
      : { status: 400, message: 'The upload was not valid.' }
  }
  return { status: 500, message: "Something went wrong. Please try again." }
}

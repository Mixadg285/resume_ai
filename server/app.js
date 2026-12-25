import { fromNodeHeaders, toNodeHandler } from 'better-auth/node'
import express from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import multer from 'multer'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { CLIENT_IP_HEADER } from './auth.js'
import { readText } from './document.js'
import { HttpError } from './errors.js'
import { applicationRoutes } from './routes/applications.js'
import { resumeRoutes } from './routes/resumes.js'
import { improveResume } from './tasks/rewrite.js'
import { reviewResume } from './tasks/review.js'

const MAX_FILE_MB = 5
const Improvements = z.array(z.string().max(1000)).min(1).max(10)
const FRONTEND = fileURLToPath(new URL('../dist', import.meta.url))

/**
 * @param {object} options
 * @param {(file: Buffer | string, task: object) => Promise<object>} options.ask Asks an AI provider to do a task with a file
 * @param {string} options.privacyNote Tells visitors where their resume goes
 * @param {object} [options.accounts] Lets visitors sign in and save resumes: { auth, signIn, resumes, applications }
 * @param {number} [options.dailyLimit] AI requests allowed per visitor per day. No limit if unset
 * @param {number} [options.guestLimit] The same, for visitors who could sign in but haven't
 * @param {number} [options.trustProxy] Number of proxies in front of the app, to find visitors' IP addresses
 */
export function createApp({ ask, privacyNote, accounts, dailyLimit, guestLimit = dailyLimit, trustProxy = 0 }) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', trustProxy)

  app.get('/api/config', (req, res) => {
    res.json({ privacyNote, signIn: accounts?.signIn ?? [] })
  })

  if (accounts) {
    const handleAuth = toNodeHandler(accounts.auth)
    app.all('/api/auth/*splat', (req, res) => {
      // Replaces anything the visitor sent, so they can't pretend to be someone else to avoid limits
      req.headers[CLIENT_IP_HEADER] = req.ip ?? ''
      return handleAuth(req, res)
    })
  }

  // Files stay in memory and are never written to disk
  const upload = multer({
    storage: multer.memoryStorage(),
    defParamCharset: 'utf8',
    limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1, fieldSize: 20 * 1024 },
  })

  const limit = limitRequests({ dailyLimit, guestLimit: accounts ? guestLimit : dailyLimit })
  const receiveFile = [requireSameOrigin, findUser(accounts), limit, upload.single('resume'), requireFile]

  app.post('/api/review', receiveFile, async (req, res) => {
    const feedback = await reviewResume(ask, req.file.buffer)
    const id = req.user && (await saveReview(accounts.resumes, req, feedback))
    res.json({ success: true, feedback, id })
  })

  app.post('/api/improve', receiveFile, async (req, res) => {
    const improvements = parseImprovements(req.body.improvements)
    res.json({ success: true, resume: await improveResume(ask, req.file.buffer, improvements) })
  })

  if (accounts) {
    const signedIn = [requireSameOrigin, findUser(accounts), requireUser]
    app.use('/api/resumes', signedIn, resumeRoutes({ ask, limit, ...accounts }))
    app.use('/api/applications', signedIn, applicationRoutes({ ask, limit, ...accounts }))
  }

  app.use('/api', () => {
    throw new HttpError(404, 'Not found.')
  })

  // The built frontend, present after `npm run build`
  app.use(express.static(FRONTEND))
  // Pages such as /dashboard exist only in the frontend. Paths with a dot are missing files.
  app.get(/^[^.]*$/, (req, res, next) => {
    res.sendFile('index.html', { root: FRONTEND }, (cause) => {
      if (cause && !res.headersSent) next(new HttpError(404, 'Not found.', { cause }))
    })
  })

  // Express recognises error handlers by their four parameters
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const { status, message } = toClientError(err)
    if (status >= 500) console.error(err)
    res.status(status).json({ success: false, error: message })
  })

  return app
}

function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Please sign in first.')
  next()
}

/** Sets req.user if the visitor is signed in. */
function findUser(accounts) {
  return async (req, res, next) => {
    const session = await accounts?.auth.api.getSession({ headers: fromNodeHeaders(req.headers) })
    req.user = session?.user
    next()
  }
}

/** Saves a review and returns its ID. If that fails, the visitor should still see the review. */
async function saveReview(resumes, { user, file }, feedback) {
  try {
    const sourceText = await readText(file.buffer, Infinity).catch(() => null)
    return await resumes.add(user.id, { fileName: file.originalname.slice(0, 200), sourceText, feedback })
  } catch (err) {
    console.error('Could not save a review:', err.message)
  }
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
function limitRequests({ dailyLimit, guestLimit }) {
  if (!dailyLimit) return (req, res, next) => next()
  return rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit: (req) => (req.user ? dailyLimit : guestLimit),
    keyGenerator: (req) => (req.user ? `user:${req.user.id}` : ipKeyGenerator(req.ip)),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req) => {
      const canGetMore = !req.user && guestLimit < dailyLimit
      throw new HttpError(
        429,
        canGetMore
          ? "You've used today's free tries. Sign in for more, or come back tomorrow."
          : "You've reached today's limit. Please come back tomorrow.",
      )
    },
  })
}

function toClientError(err) {
  if (err instanceof HttpError) return err
  // From express.json, such as when the body is too large
  if (err.type?.startsWith('entity.')) return { status: 400, message: 'The request was not valid.' }
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? { status: 413, message: `Please upload a file smaller than ${MAX_FILE_MB} MB.` }
      : { status: 400, message: 'The upload was not valid.' }
  }
  return { status: 500, message: "Something went wrong. Please try again." }
}

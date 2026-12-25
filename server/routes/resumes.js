import express from 'express'
import { HttpError } from '../errors.js'
import { improveResume } from '../tasks/rewrite.js'
import { answersBody, checkId } from './shared.js'

const notFound = () => new HttpError(404, "We couldn't find this resume. It may have been deleted.")

/** Routes for a signed-in user's own resumes. */
export function resumeRoutes({ ask, limit, resumes }) {
  const router = express.Router()
  router.param('id', checkId(notFound))

  router.get('/', async (req, res) => {
    res.json({ success: true, resumes: await resumes.list(req.user.id) })
  })

  router.get('/:id', async (req, res) => {
    const resume = await resumes.get(req.user.id, req.params.id)
    if (!resume) throw notFound()
    const { sourceText, ...rest } = resume
    res.json({ success: true, resume: { ...rest, canImprove: Boolean(sourceText) } })
  })

  router.post('/:id/improve', limit, async (req, res) => {
    const resume = await resumes.get(req.user.id, req.params.id)
    if (!resume) throw notFound()
    if (!resume.sourceText) throw new HttpError(422, "We couldn't read the text of this file, so we can't rewrite it.")
    const improved = await improveResume(ask, resume.sourceText, resume.feedback.improvements)
    await resumes.saveImproved(req.user.id, resume.id, improved)
    res.json({ success: true, resume: improved })
  })

  router.put('/:id/answers', answersBody, async (req, res) => {
    if (!(await resumes.saveAnswers(req.user.id, req.params.id, req.body))) throw notFound()
    res.json({ success: true })
  })

  router.delete('/:id', async (req, res) => {
    if (!(await resumes.remove(req.user.id, req.params.id))) throw notFound()
    res.json({ success: true })
  })

  return router
}

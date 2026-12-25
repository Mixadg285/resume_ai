import express from 'express'
import { z } from 'zod'
import { cleanResume, listAnsweredLines } from '../../src/resume.js'
import { HttpError } from '../errors.js'
import { findAddedTerms, matchJob } from '../tasks/match.js'
import { tailorResume } from '../tasks/rewrite.js'
import { answersBody, body, checkId } from './shared.js'

const MAX_AD_LENGTH = 8000

const name = z.string().trim().max(200)
const NewApplication = z.object({ company: name.min(1), role: name.min(1) })
const NewMatch = z.object({ resumeId: z.uuid(), jobAd: z.string().trim().min(100).max(MAX_AD_LENGTH) })
const Changes = z
  .strictObject({
    company: name,
    role: name.min(1),
    status: z.enum(['saved', 'applied', 'interview', 'offer', 'rejected']),
    appliedOn: z.iso.date().nullable(),
    notes: z.string().max(5000),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0)

const notFound = () => new HttpError(404, "We couldn't find this application. It may have been deleted.")
const noResume = () => new HttpError(404, "We couldn't find this resume. It may have been deleted.")

/** Routes for a signed-in user's own job applications. */
export function applicationRoutes({ ask, limit, resumes, applications }) {
  const router = express.Router()
  router.param('id', checkId(notFound))

  /** The resume's text, plus facts the user has since added to its improved version. */
  async function getSource(userId, resumeId) {
    const resume = resumeId && (await resumes.get(userId, resumeId))
    if (!resume) throw noResume()
    if (!resume.sourceText) throw new HttpError(422, "We couldn't read the text of this resume's file.")
    const added = resume.improved ? listAnsweredLines(cleanResume(resume.improved), resume.answers) : []
    return [resume.sourceText, ...(added.length > 0 ? ['Added by the candidate:', ...added] : [])].join('\n')
  }

  router.get('/', async (req, res) => {
    res.json({ success: true, applications: await applications.list(req.user.id) })
  })

  router.post('/', body(NewApplication, 'Please enter the company and the role.'), async (req, res) => {
    res.json({ success: true, id: await applications.add(req.user.id, req.body) })
  })

  const matchBody = body(
    NewMatch,
    `Please choose a resume and paste a job ad of 100 to ${MAX_AD_LENGTH.toLocaleString('en')} characters.`,
  )
  router.post('/match', matchBody, limit, async (req, res) => {
    const { resumeId, jobAd } = req.body
    const { company, role, ...match } = await matchJob(ask, await getSource(req.user.id, resumeId), jobAd)
    const id = await applications.add(req.user.id, {
      resumeId,
      jobAd,
      match,
      company: company.slice(0, 200),
      role: role.slice(0, 200) || 'Untitled role',
    })
    res.json({ success: true, id })
  })

  router.get('/:id', async (req, res) => {
    const application = await applications.get(req.user.id, req.params.id)
    if (!application) throw notFound()
    const resume = application.resumeId && (await resumes.get(req.user.id, application.resumeId))
    res.json({ success: true, application: { ...application, resumeName: resume?.fileName ?? null } })
  })

  router.patch('/:id', body(Changes), async (req, res) => {
    if (!(await applications.update(req.user.id, req.params.id, req.body))) throw notFound()
    res.json({ success: true })
  })

  router.post('/:id/tailor', limit, async (req, res) => {
    const application = await applications.get(req.user.id, req.params.id)
    if (!application?.match) throw notFound()
    const { resumeId, role, jobAd, match } = application
    const source = await getSource(req.user.id, resumeId)
    const resume = await tailorResume(ask, source, { role, ...match })
    const tailored = { resume, addedTerms: findAddedTerms(resume, source, jobAd) }
    await applications.saveTailored(req.user.id, application.id, tailored)
    res.json({ success: true, tailored })
  })

  router.put('/:id/answers', answersBody, async (req, res) => {
    if (!(await applications.saveAnswers(req.user.id, req.params.id, req.body))) throw notFound()
    res.json({ success: true })
  })

  router.delete('/:id', async (req, res) => {
    if (!(await applications.remove(req.user.id, req.params.id))) throw notFound()
    res.json({ success: true })
  })

  return router
}

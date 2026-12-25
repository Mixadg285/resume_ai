import { randomUUID } from 'node:crypto'
import { clean, own, toJson } from './database.js'

const MAX_LISTED = 500

// Names used by the rest of the app, and their columns
const EDITABLE = { company: 'company', role: 'role', status: 'status', appliedOn: 'applied_on', notes: 'notes' }

/** Stores job applications. Every method takes the user's ID, so people can only reach their own. */
export function createApplications(db) {
  return {
    async add(userId, { resumeId = null, company, role, jobAd, match }) {
      const id = randomUUID()
      await db
        .insertInto('application')
        .values({
          id,
          user_id: userId,
          resume_id: resumeId,
          company: clean(company),
          role: clean(role),
          status: 'saved',
          notes: '',
          job_ad: jobAd && clean(jobAd),
          match: match && toJson(match),
          answers: '{}',
          created_at: new Date(),
        })
        .execute()
      return id
    },

    async list(userId) {
      const rows = await db
        .selectFrom('application')
        .select(['id', 'company', 'role', 'status', 'applied_on', 'match', 'created_at'])
        .select((eb) => eb('tailored', 'is not', null).as('is_tailored'))
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .limit(MAX_LISTED)
        .execute()
      return rows.map(({ match, ...row }) => ({
        id: row.id,
        company: row.company,
        role: row.role,
        status: row.status,
        appliedOn: row.applied_on,
        createdAt: row.created_at,
        isTailored: row.is_tailored,
        requirements: match && {
          met: match.requirements.filter(({ status }) => status === 'met').length,
          total: match.requirements.length,
        },
      }))
    },

    async get(userId, id) {
      const row = await own(db.selectFrom('application').selectAll(), userId, id).executeTakeFirst()
      return (
        row && {
          id: row.id,
          resumeId: row.resume_id,
          company: row.company,
          role: row.role,
          status: row.status,
          appliedOn: row.applied_on,
          notes: row.notes,
          jobAd: row.job_ad,
          match: row.match,
          tailored: row.tailored,
          answers: row.answers,
          createdAt: row.created_at,
        }
      )
    },

    update(userId, id, changes) {
      const values = Object.entries(changes).map(([name, value]) => [EDITABLE[name], value && clean(value)])
      return isChanged(own(db.updateTable('application').set(Object.fromEntries(values)), userId, id))
    },

    // Blanks change with each rewrite, so old answers no longer fit
    saveTailored: (userId, id, tailored) =>
      isChanged(own(db.updateTable('application').set({ tailored: toJson(tailored), answers: '{}' }), userId, id)),

    saveAnswers: (userId, id, answers) =>
      isChanged(own(db.updateTable('application').set({ answers: toJson(answers) }), userId, id)),

    async remove(userId, id) {
      const { numDeletedRows } = await own(db.deleteFrom('application'), userId, id).executeTakeFirst()
      return numDeletedRows > 0n
    },
  }
}

async function isChanged(query) {
  const { numUpdatedRows } = await query.executeTakeFirst()
  return numUpdatedRows > 0n
}

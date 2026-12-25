import { randomUUID } from 'node:crypto'

const MAX_LISTED = 100

/** Stores reviewed resumes. Every method takes the user's ID, so people can only reach their own. */
export function createResumes(db) {
  const own = (query, userId, id) => query.where('user_id', '=', userId).where('id', '=', id)

  return {
    async add(userId, { fileName, sourceText, feedback }) {
      const id = randomUUID()
      await db
        .insertInto('resume')
        .values({
          id,
          user_id: userId,
          file_name: clean(fileName),
          source_text: sourceText && clean(sourceText),
          score: feedback.score,
          feedback: toJson(feedback),
          answers: '{}',
          created_at: new Date(),
        })
        .execute()
      return id
    },

    async list(userId) {
      const rows = await db
        .selectFrom('resume')
        .select(['id', 'file_name', 'score', 'created_at', (eb) => eb('improved', 'is not', null).as('is_improved')])
        .where('user_id', '=', userId)
        .orderBy('created_at', 'desc')
        .limit(MAX_LISTED)
        .execute()
      return rows.map((row) => ({
        id: row.id,
        fileName: row.file_name,
        score: row.score,
        createdAt: row.created_at,
        isImproved: row.is_improved,
      }))
    },

    async get(userId, id) {
      const row = await own(db.selectFrom('resume').selectAll(), userId, id).executeTakeFirst()
      return (
        row && {
          id: row.id,
          fileName: row.file_name,
          sourceText: row.source_text,
          feedback: row.feedback,
          improved: row.improved,
          answers: row.answers,
          createdAt: row.created_at,
        }
      )
    },

    // Blanks change with each rewrite, so old answers no longer fit
    saveImproved: (userId, id, improved) =>
      own(db.updateTable('resume').set({ improved: toJson(improved), answers: '{}' }), userId, id).execute(),

    async saveAnswers(userId, id, answers) {
      const { numUpdatedRows } = await own(
        db.updateTable('resume').set({ answers: toJson(answers) }),
        userId,
        id,
      ).executeTakeFirst()
      return numUpdatedRows > 0n
    },

    async remove(userId, id) {
      const { numDeletedRows } = await own(db.deleteFrom('resume'), userId, id).executeTakeFirst()
      return numDeletedRows > 0n
    },
  }
}

// Postgres can't store null characters, which some PDFs contain
const clean = (text) => text.replaceAll('\0', '')
const toJson = (value) => JSON.stringify(value, (key, item) => (typeof item === 'string' ? clean(item) : item))

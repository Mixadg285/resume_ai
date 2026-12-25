import { Kysely, PGliteDialect, PostgresDialect } from 'kysely'
import { Migrator } from 'kysely/migration'
import pg from 'pg'

const LOCAL_FOLDER = '.data'

/** Connects to Postgres, or runs one inside this process if there is no URL, saving to a local folder. */
export async function openDatabase(url, localFolder = LOCAL_FOLDER) {
  if (!url) {
    // A development dependency, so only loaded when needed
    const { PGlite } = await import('@electric-sql/pglite')
    return new Kysely({ dialect: new PGliteDialect({ pglite: await PGlite.create(localFolder) }) })
  }
  const pool = new pg.Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 15_000 })
  // Neon closes idle connections when it sleeps. Without this, that would crash the server.
  pool.on('error', (err) => console.error('Idle database connection closed:', err.message))
  return new Kysely({ dialect: new PostgresDialect({ pool }) })
}

/** Creates or updates this app's own tables. Better Auth creates its tables first, in auth.js. */
export async function migrate(db) {
  const { error } = await new Migrator({ db, provider: { getMigrations: async () => MIGRATIONS } }).migrateToLatest()
  if (error) throw error
}

// Runs in order of name, once each. Add new ones instead of changing old ones.
const MIGRATIONS = {
  '001_resume': {
    up: async (db) => {
      await db.schema
        .createTable('resume')
        .addColumn('id', 'uuid', (col) => col.primaryKey())
        .addColumn('user_id', 'text', (col) => col.notNull().references('user.id').onDelete('cascade'))
        .addColumn('file_name', 'text', (col) => col.notNull())
        .addColumn('source_text', 'text') // Null if the file had no readable text
        .addColumn('score', 'integer', (col) => col.notNull())
        .addColumn('feedback', 'jsonb', (col) => col.notNull())
        .addColumn('improved', 'jsonb')
        .addColumn('answers', 'jsonb', (col) => col.notNull()) // What the user wrote in the blanks
        .addColumn('created_at', 'timestamptz', (col) => col.notNull())
        .execute()
      await db.schema.createIndex('resume_user_created').on('resume').columns(['user_id', 'created_at']).execute()
    },
  },
}

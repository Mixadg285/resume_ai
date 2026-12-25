import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'

export const CLIENT_IP_HEADER = 'x-client-ip'

/**
 * Sets up sign-in with Google and GitHub, and creates its database tables.
 *
 * @param {object} options
 * @param {import('kysely').Kysely} options.db
 * @param {string} options.secret Protects sign-in cookies
 * @param {string} options.url Address visitors use to open the site
 * @param {object} options.providers Client ID and secret of each sign-in service, such as { google: { clientId, clientSecret } }
 * @param {object[]} [options.plugins]
 */
export async function createAuth({ db, secret, url, providers, plugins = [] }) {
  const auth = betterAuth({
    database: { db, type: 'postgres' },
    secret,
    baseURL: url,
    socialProviders: providers,
    onAPIError: { errorURL: `${url}/sign-in` },
    account: { encryptOAuthTokens: true },
    // There are no passwords to ask for again, so allow deleting an account at any time while signed in
    session: { freshAge: 0 },
    user: { deleteUser: { enabled: true } },
    advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
    plugins,
  })
  const { runMigrations } = await getMigrations(auth.options)
  await runMigrations()
  return auth
}

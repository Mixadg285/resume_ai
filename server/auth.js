import { betterAuth } from 'better-auth'
import { getMigrations } from 'better-auth/db/migration'

export const CLIENT_IP_HEADER = 'x-client-ip'

/**
 * Sets up sign-in with Google, GitHub and email, and creates its database tables.
 *
 * @param {object} options
 * @param {import('kysely').Kysely} options.db
 * @param {string} options.secret Protects sign-in cookies
 * @param {string} options.url Address visitors use to open the site
 * @param {object} options.providers Client ID and secret of each sign-in service, such as { google: { clientId, clientSecret } }
 * @param {(email: { to: string, subject: string, text: string, button: string, url: string }) => Promise<void>} [options.sendEmail]
 *   Turns on signing up with an email address and password, which needs emails to confirm addresses and reset passwords
 * @param {object[]} [options.plugins]
 */
export async function createAuth({ db, secret, url, providers, sendEmail, plugins = [] }) {
  const auth = betterAuth({
    database: { db, type: 'postgres' },
    secret,
    baseURL: url,
    socialProviders: providers,
    onAPIError: { errorURL: `${url}/sign-in` },
    account: { encryptOAuthTokens: true },
    ...(sendEmail && emailSignIn({ sendEmail, url })),
    // Most people have no password to ask for again, so allow deleting an account at any time while signed in
    session: { freshAge: 0 },
    user: { deleteUser: { enabled: true } },
    advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
    plugins,
  })
  const { runMigrations } = await getMigrations(auth.options)
  await runMigrations()
  return auth
}

function emailSignIn({ sendEmail, url: siteUrl }) {
  const hourly = (max) => ({ window: 60 * 60, max })
  return {
    emailAndPassword: {
      enabled: true,
      // Without this, someone could sign up with another person's address and wait for them to use it
      requireEmailVerification: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, url }) =>
        sendEmail({
          to: user.email,
          subject: 'Choose a new password',
          text: "Use this link within an hour to choose a new Resuleaf password. If you didn't ask for it, you can ignore this email.",
          button: 'Choose a new password',
          url,
        }),
      // The page says the same as for a new address, so that it doesn't reveal who has an account
      onExistingUserSignUp: ({ user }) =>
        sendEmail({
          to: user.email,
          subject: 'You already have an account',
          text: 'Someone, probably you, tried to create a Resuleaf account with this address, but it already has one. Sign in the way you did before, or reset your password from the sign-in page.',
          button: 'Sign in',
          url: `${siteUrl}/sign-in`,
        }),
    },
    emailVerification: {
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) =>
        sendEmail({
          to: user.email,
          subject: 'Confirm your email address',
          text: "Use this link within an hour to finish creating your Resuleaf account. If you didn't sign up, ignore this email and don't open the link.",
          button: 'Confirm my email',
          url,
        }),
    },
    // Per visitor, so nobody can use the site to flood an inbox. Only applies in production.
    rateLimit: {
      customRules: {
        '/sign-up/email': hourly(5),
        '/request-password-reset': hourly(5),
        '/send-verification-email': hourly(5),
      },
    },
  }
}

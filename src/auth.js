import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();

const MESSAGES = {
  INVALID_EMAIL: 'Please enter a valid email address.',
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Try again, or reset your password.",
  EMAIL_NOT_VERIFIED: "Please confirm your email first. We've sent you a new link, so check your inbox and spam folder.",
  PASSWORD_TOO_SHORT: 'Please choose a password with at least 8 characters.',
  PASSWORD_TOO_LONG: 'Please choose a password with at most 128 characters.',
  TOKEN_EXPIRED: 'That link has expired. Sign in with your email and password to get a new one.',
  INVALID_TOKEN: "That link doesn't work any more. Sign in, or ask for a new one.",
  // The address was used to sign up here, but never confirmed
  account_not_linked:
    'An account with this email is waiting to be confirmed. Reset its password, then sign in with your email to confirm it.',
};

/** Turns an error from signing in or up into a message for the visitor. */
export function describeAuthError({ code, status }) {
  if (status === 429) return 'Too many tries. Please wait a while, then try again.';
  return MESSAGES[code] ?? 'Something went wrong. Please try again.';
}

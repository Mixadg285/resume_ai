import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { authClient } from '../auth';
import ErrorMessage from '../components/ErrorMessage';
import Page from '../components/Page';
import { useSession } from '../session';
import { CARD, SECONDARY, TEXT_LINK } from '../styles';

const NAMES = { google: 'Google', github: 'GitHub' };

const SignIn = () => {
  const { user, isPending, signIn } = useSession();
  const [params] = useSearchParams();
  const [busyWith, setBusyWith] = useState(null);
  const [error, setError] = useState(params.has('error') ? "We couldn't sign you in. Please try again." : null);

  if (user) return <Navigate to="/dashboard" replace />;
  if (!isPending && signIn.length === 0) return <Navigate to="/" replace />;

  const handleSignIn = async (provider) => {
    setBusyWith(provider);
    setError(null);
    // On success, this leaves for the sign-in service
    const result = await authClient.signIn.social({ provider, callbackURL: '/dashboard', errorCallbackURL: '/sign-in' });
    if (result.error) {
      console.error('Could not sign in:', result.error);
      setError("We couldn't sign you in. Please try again.");
      setBusyWith(null);
    }
  };

  return (
    <Page title="Sign in">
      <div className={CARD}>
        <p className="mb-6 text-slate-700 leading-relaxed">
          Sign in to save your reviews and improved resumes. There's no password to remember, and your account is created
          the first time.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          {signIn.map((provider) => (
            <button
              key={provider}
              type="button"
              disabled={busyWith !== null}
              onClick={() => handleSignIn(provider)}
              className={`${SECONDARY} flex-1`}
            >
              {busyWith === provider ? `Opening ${NAMES[provider]}...` : `Continue with ${NAMES[provider]}`}
            </button>
          ))}
        </div>
        <ErrorMessage>{error}</ErrorMessage>
        <p className="mt-6 text-sm text-slate-600">
          We receive your name, email address and profile picture. See{' '}
          <Link to="/privacy" className={TEXT_LINK}>
            how we handle your data
          </Link>
          .
        </p>
      </div>
    </Page>
  );
};

export default SignIn;

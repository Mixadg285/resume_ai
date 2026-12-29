import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { authClient, describeAuthError } from '../auth';
import AuthPage from '../components/AuthPage';
import ErrorMessage from '../components/ErrorMessage';
import Field, { PasswordField } from '../components/Field';
import SocialSignIn from '../components/SocialSignIn';
import { useSession } from '../session';
import { PRIMARY, SECONDARY, TEXT_LINK } from '../styles';
import { useAuthForm } from '../useAuthForm';

// Where the link in the email leads. By then the visitor is signed in, so that page sends them to their resumes.
const callbackURL = '/sign-in';

const SignUp = () => {
  const { user, isPending, signIn } = useSession();
  const { error, isBusy, sent, handleSubmit } = useAuthForm((fields) =>
    authClient.signUp.email({ ...fields, name: fields.name.trim(), callbackURL }),
  );

  if (user) return <Navigate to="/dashboard" replace />;
  if (!isPending && signIn.length === 0) return <Navigate to="/" replace />;
  if (sent) return <CheckEmail key="sent" email={sent.email} />;

  return (
    <AuthPage
      title="Create your account"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/sign-in" className={TEXT_LINK}>
            Sign in
          </Link>
        </>
      }
    >
      <p className="mb-6 text-moss">Save your resumes, match them to jobs and track your applications. It's free.</p>
      <SocialSignIn />
      {signIn.includes('email') && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Field label="Name" name="name" autoComplete="name" maxLength={100} pattern=".*\S.*" title="Enter your name" />
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <PasswordField label="Password" name="password" />
          <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full`}>
            {isBusy ? 'Creating your account...' : 'Create account'}
          </button>
        </form>
      )}
      <ErrorMessage>{error}</ErrorMessage>
      <p className="mt-6 text-sm text-moss">
        See{' '}
        <Link to="/privacy" className={TEXT_LINK}>
          how we handle your data
        </Link>
        .
      </p>
    </AuthPage>
  );
};

const CheckEmail = ({ email }) => {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);

  const handleResend = async () => {
    setStatus('sending');
    setError(null);
    const result = await authClient.sendVerificationEmail({ email, callbackURL });
    if (result.error) setError(describeAuthError(result.error));
    setStatus(result.error ? 'idle' : 'sent');
  };

  return (
    <AuthPage title="Check your email">
      <p className="mb-5 break-words">
        We've sent a link to <strong>{email}</strong>. Open it to finish creating your account. It works for one hour.
      </p>
      <p className="mb-5 text-moss">Nothing there? Look in your spam folder, or send it again.</p>
      <button type="button" disabled={status === 'sending'} onClick={handleResend} className={SECONDARY}>
        {status === 'sending' ? 'Sending...' : 'Send it again'}
      </button>
      <p role="status" className="mt-3">
        {status === 'sent' && 'Sent. It can take a minute to arrive.'}
      </p>
      <ErrorMessage>{error}</ErrorMessage>
    </AuthPage>
  );
};

export default SignUp;

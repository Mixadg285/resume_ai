import { Link, Navigate, useSearchParams } from 'react-router';
import { authClient, describeAuthError } from '../auth';
import AuthPage from '../components/AuthPage';
import ErrorMessage from '../components/ErrorMessage';
import Field from '../components/Field';
import SocialSignIn from '../components/SocialSignIn';
import { useSession } from '../session';
import { PRIMARY, TEXT_LINK } from '../styles';
import { useAuthForm } from '../useAuthForm';

const SignIn = () => {
  const { user, isPending, signIn } = useSession();
  const [params] = useSearchParams();
  // Google, GitHub and the links in emails come back here if something went wrong
  const { error, isBusy, handleSubmit } = useAuthForm(
    ({ email, password }) => authClient.signIn.email({ email, password, callbackURL: '/sign-in' }),
    params.has('error') ? describeAuthError({ code: params.get('error') }) : null,
  );

  if (user) return <Navigate to="/dashboard" replace />;
  if (!isPending && signIn.length === 0) return <Navigate to="/" replace />;

  return (
    <AuthPage
      title="Sign in"
      footer={
        <>
          New here?{' '}
          <Link to="/sign-up" className={TEXT_LINK}>
            Create an account
          </Link>
        </>
      }
    >
      <SocialSignIn />
      {signIn.includes('email') && (
        <form onSubmit={handleSubmit} className="mt-6 first:mt-0 space-y-4">
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" />
          <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full`}>
            {isBusy ? 'Signing in...' : 'Sign in'}
          </button>
          <p>
            <Link to="/forgot-password" className={TEXT_LINK}>
              Forgot your password?
            </Link>
          </p>
        </form>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </AuthPage>
  );
};

export default SignIn;

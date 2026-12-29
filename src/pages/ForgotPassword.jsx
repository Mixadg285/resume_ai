import { Link, Navigate } from 'react-router';
import { authClient } from '../auth';
import AuthPage from '../components/AuthPage';
import ErrorMessage from '../components/ErrorMessage';
import Field from '../components/Field';
import { useSession } from '../session';
import { PRIMARY, TEXT_LINK } from '../styles';
import { useAuthForm } from '../useAuthForm';

const ForgotPassword = () => {
  const { isPending, signIn } = useSession();
  const { error, isBusy, sent, handleSubmit } = useAuthForm(({ email }) =>
    authClient.requestPasswordReset({ email, redirectTo: '/reset-password' }),
  );
  if (!isPending && !signIn.includes('email')) return <Navigate to="/" replace />;

  return (
    <AuthPage
      title="Reset your password"
      footer={
        <Link to="/sign-in" className={TEXT_LINK}>
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        // The same whether or not there is an account, so nobody can use this to find out who has one
        <p role="status" className="break-words">
          If <strong>{sent.email}</strong> has an account, we've sent it a link to choose a new password. It works for
          one hour. Check your spam folder too.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-moss">Enter your email, and we'll send you a link to choose a new password.</p>
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full`}>
            {isBusy ? 'Sending...' : 'Send the link'}
          </button>
        </form>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </AuthPage>
  );
};

export default ForgotPassword;

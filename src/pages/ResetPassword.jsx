import { Link, useSearchParams } from 'react-router';
import { authClient } from '../auth';
import AuthPage from '../components/AuthPage';
import ErrorMessage from '../components/ErrorMessage';
import { PasswordField } from '../components/Field';
import { PRIMARY, TEXT_LINK } from '../styles';
import { useAuthForm } from '../useAuthForm';

/** Opened from the link in the email, which adds a token to the address. */
const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const { error, isBusy, sent, handleSubmit } = useAuthForm(({ password }) =>
    authClient.resetPassword({ newPassword: password, token }),
  );

  return (
    <AuthPage title="Choose a new password">
      {sent ? (
        <p role="status">
          Your password is changed.{' '}
          <Link to="/sign-in" className={TEXT_LINK}>
            Sign in with it
          </Link>
        </p>
      ) : token ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <PasswordField label="New password" name="password" />
          <button type="submit" disabled={isBusy} className={`${PRIMARY} w-full`}>
            {isBusy ? 'Saving...' : 'Save new password'}
          </button>
        </form>
      ) : (
        <p>
          This link has expired or was already used.{' '}
          <Link to="/forgot-password" className={TEXT_LINK}>
            Send a new one
          </Link>
        </p>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </AuthPage>
  );
};

export default ResetPassword;

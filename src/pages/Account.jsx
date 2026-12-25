import { useState } from 'react';
import { authClient } from '../auth';
import ErrorMessage from '../components/ErrorMessage';
import Page from '../components/Page';
import { useSession } from '../session';
import { CARD, DANGER, SECONDARY } from '../styles';

const Account = () => {
  const { user } = useSession();
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  // Loads the home page afresh, so nothing from the account stays on screen
  const leave = async (action, message) => {
    setIsBusy(true);
    setError(null);
    const result = await action();
    if (!result.error) return window.location.assign('/');
    console.error(message, result.error);
    setError(message);
    setIsBusy(false);
  };

  const handleDelete = () => {
    if (!window.confirm("Delete your account, every saved resume and every application? This can't be undone.")) return;
    leave(() => authClient.deleteUser(), "We couldn't delete your account. Please try again.");
  };

  return (
    <Page title="Account">
      <div className={CARD}>
        <p className="font-semibold text-slate-900 break-words">{user.name}</p>
        <p className="mb-5 text-slate-600 break-words">{user.email}</p>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => leave(() => authClient.signOut(), "We couldn't sign you out. Please try again.")}
          className={SECONDARY}
        >
          Sign out
        </button>
      </div>
      <div className={`${CARD} mt-4`}>
        <h2 className="text-lg font-semibold text-slate-900">Delete account</h2>
        <p className="mt-2 mb-5 text-slate-700">This permanently deletes your account, resumes, reviews and applications.</p>
        <button type="button" disabled={isBusy} onClick={handleDelete} className={DANGER}>
          Delete my account
        </button>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </Page>
  );
};

export default Account;

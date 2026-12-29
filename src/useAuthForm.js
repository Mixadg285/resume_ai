import { useState } from 'react';
import { describeAuthError } from './auth';

/** Runs an authClient action with a form's fields, and keeps track of how it went. */
export function useAuthForm(action, initialError = null) {
  const [error, setError] = useState(initialError);
  const [isBusy, setIsBusy] = useState(false);
  const [sent, setSent] = useState(null); // The fields, once it worked

  const handleSubmit = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setIsBusy(true);
    setError(null);
    const result = await action(fields);
    setIsBusy(false);
    if (result.error) setError(describeAuthError(result.error));
    else setSent(fields);
  };

  return { error, isBusy, sent, handleSubmit };
}

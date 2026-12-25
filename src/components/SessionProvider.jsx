import { useEffect, useState } from 'react';
import { authClient } from '../auth';
import { SessionContext } from '../session';

const SessionProvider = ({ children }) => {
  const [config, setConfig] = useState(null);

  useEffect(() => {
    fetch('/api/config')
      .then((response) => response.json())
      .then(setConfig)
      .catch((err) => {
        console.error('Could not load settings:', err);
        setConfig({ signIn: [], privacyNote: '' });
      });
  }, []);

  // Accounts are optional, so only ask who is signed in when the server has them
  if (config?.signIn.length > 0) return <WithAccounts config={config}>{children}</WithAccounts>;
  const value = { signIn: [], privacyNote: '', ...config, user: null, isPending: !config };
  return <SessionContext value={value}>{children}</SessionContext>;
};

const WithAccounts = ({ config, children }) => {
  const { data, isPending } = authClient.useSession();
  return <SessionContext value={{ ...config, user: data?.user ?? null, isPending }}>{children}</SessionContext>;
};

export default SessionProvider;

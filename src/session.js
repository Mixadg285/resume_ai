import { createContext, use } from 'react';

/** { user, isPending, signIn, privacyNote }, where signIn lists the available sign-in services. */
export const SessionContext = createContext(null);

export const useSession = () => use(SessionContext);

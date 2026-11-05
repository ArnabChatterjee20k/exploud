import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ID, type Models } from 'react-native-appwrite';
import { account } from './appwrite';
import { stopPush } from './push';

type Session = {
  user: Models.User<Models.Preferences> | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Session['user']>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    account
      .get()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await account.createEmailPasswordSession({ email, password });
    setUser(await account.get());
  }, []);

  const signUp = useCallback(
    async (email: string, password: string) => {
      await account.create({ userId: ID.unique(), email, password });
      await signIn(email, password);
    },
    [signIn],
  );

  const signOut = useCallback(async () => {
    stopPush(); // per docs: close Push before deleting the session
    await account.deleteSession({ sessionId: 'current' }).catch(() => {});
    setUser(null);
  }, []);

  return (
    <SessionContext.Provider value={{ user, loading, signIn, signUp, signOut }}>{children}</SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession outside SessionProvider');
  return ctx;
}

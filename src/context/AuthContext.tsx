import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  db,
  doc,
  getDoc,
  onAuthStateChanged,
  signOutCurator,
  type User,
} from '../lib/firebase';

interface AuthContextValue {
  /** Set only when the signed-in account is listed in the admins collection. */
  curator: User | null;
  ready: boolean;
}

const AuthContext = createContext<AuthContextValue>({ curator: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [curator, setCurator] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setCurator(null);
        setReady(true);
        return;
      }

      try {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        if (!active) return;
        if (adminSnap.exists()) {
          setCurator(user);
        } else {
          // A normal Firebase account is not a curator. Sign it out so the
          // public site never looks half logged in.
          await signOutCurator().catch(() => undefined);
          if (active) setCurator(null);
        }
      } catch {
        if (active) setCurator(null);
      } finally {
        if (active) setReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({ curator, ready }), [curator, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}

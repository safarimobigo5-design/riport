import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import {
  checkIsAdmin,
  fetchUserProfile,
  upsertUserProfile,
  type UserProfile,
} from '../lib/reportsApi';

export interface SessionState {
  ready: boolean;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
  saveProfile: (fullName: string, roleTitle: string) => Promise<void>;
}

const AuthContext = createContext<SessionState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setIsAdmin(false);
        setReady(true);
        return;
      }

      try {
        const [existingProfile, adminFlag] = await Promise.all([
          fetchUserProfile(nextUser.uid),
          checkIsAdmin(nextUser.uid, nextUser.email, nextUser.emailVerified),
        ]);

        if (existingProfile) {
          setProfile(existingProfile);
        } else {
          const fallbackName = nextUser.displayName?.trim() || nextUser.email?.split('@')[0] || 'Staff Member';
          const fallbackEmail = nextUser.email ?? '';
          await upsertUserProfile(
            nextUser.uid,
            { fullName: fallbackName, roleTitle: adminFlag ? 'ተቆጣጣሪ · Supervisor' : 'መምህር · Teacher', email: fallbackEmail },
            false,
          );
          setProfile({
            uid: nextUser.uid,
            fullName: fallbackName,
            roleTitle: adminFlag ? 'ተቆጣጣሪ · Supervisor' : 'መምህር · Teacher',
            email: fallbackEmail,
          });
        }
        setIsAdmin(adminFlag);
      } catch (err) {
        console.error('Failed to hydrate session:', err);
      } finally {
        setReady(true);
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return true;
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setAuthError(
          `ይህ ድረ-ገጽ (${host}) በFirebase Authorized domains ውስጥ አልተመዘገበም። በFirebase Console → Authentication → Settings → Authorized domains ላይ "${host}" ይጨምሩ።`,
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Sign-in failed';
        setAuthError(msg);
      }
      return false;
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const saveProfile = useCallback(
    async (fullName: string, roleTitle: string) => {
      if (!user) return;
      const cleanName = fullName.trim().slice(0, 200) || 'Staff Member';
      const cleanRole = roleTitle.trim().slice(0, 200);
      const email = user.email ?? '';
      await upsertUserProfile(
        user.uid,
        { fullName: cleanName, roleTitle: cleanRole, email },
        profile !== null,
      );
      setProfile({
        uid: user.uid,
        fullName: cleanName,
        roleTitle: cleanRole,
        email,
      });
    },
    [profile, user],
  );

  return (
    <AuthContext.Provider
      value={{
        ready,
        user,
        profile,
        isAdmin,
        authBusy,
        authError,
        signInWithGoogle,
        logout,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): SessionState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

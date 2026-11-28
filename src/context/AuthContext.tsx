import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { PublicUser } from '../../shared/types';
import {
  api,
  getStoredDemoToken,
  getStoredUserToken,
  setStoredDemoToken,
  setStoredUserToken,
} from '../lib/api';
import { supabase } from '../lib/supabase';

interface AuthContextValue {
  isAdmin: boolean;
  adminEmail: string | null;
  user: PublicUser | null;
  isUserLoggedIn: boolean;
  loading: boolean;
  authMode: 'supabase' | 'demo';
  loginWithSupabase: (email: string, password: string) => Promise<void>;
  loginDemo: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  userLogin: (email: string, password: string) => Promise<void>;
  userRegister: (name: string, email: string, password: string) => Promise<void>;
  userLogout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const authMode: 'supabase' | 'demo' = supabase ? 'supabase' : 'demo';

  useEffect(() => {
    let mounted = true;

    async function checkAuth() {
      try {
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user && mounted) {
            setIsAdmin(true);
            setAdminEmail(data.session.user.email ?? 'Admin');
          }
        } else if (getStoredDemoToken()) {
          const res = await api.verifyAdmin();
          if (res.authenticated && mounted) {
            setIsAdmin(true);
            setAdminEmail(res.email);
          }
        }
      } catch {
        setStoredDemoToken(null);
        if (mounted) {
          setIsAdmin(false);
          setAdminEmail(null);
        }
      }

      try {
        if (getStoredUserToken()) {
          const res = await api.userMe();
          if (res.user && mounted) {
            setUser({ id: res.user.userId, email: res.user.email, name: res.user.name });
          }
        }
      } catch {
        setStoredUserToken(null);
        if (mounted) setUser(null);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    checkAuth();

    if (supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setIsAdmin(true);
          setAdminEmail(session.user.email ?? 'Admin');
        } else {
          setIsAdmin(false);
          setAdminEmail(null);
        }
      });
      return () => {
        mounted = false;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, []);

  const loginWithSupabase = async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (data.user) {
      setIsAdmin(true);
      setAdminEmail(data.user.email ?? email);
    }
  };

  const loginDemo = async (email: string, password: string) => {
    const res = await api.demoLogin(email, password);
    setStoredDemoToken(res.token);
    setIsAdmin(true);
    setAdminEmail(res.user.email);
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setStoredDemoToken(null);
    setIsAdmin(false);
    setAdminEmail(null);
  };

  const userLogin = async (email: string, password: string) => {
    const res = await api.userLogin(email, password);
    setStoredUserToken(res.token);
    setUser(res.user);
  };

  const userRegister = async (name: string, email: string, password: string) => {
    const res = await api.userRegister(name, email, password);
    setStoredUserToken(res.token);
    setUser(res.user);
  };

  const userLogout = () => {
    setStoredUserToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isAdmin,
        adminEmail,
        user,
        isUserLoggedIn: Boolean(user),
        loading,
        authMode,
        loginWithSupabase,
        loginDemo,
        logout,
        userLogin,
        userRegister,
        userLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

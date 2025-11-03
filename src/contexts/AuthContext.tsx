import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  authDisabled: boolean;
  signUp: (email: string, password: string, metadata?: { full_name?: string; institution?: string; year_of_study?: string }) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signInWithGoogle: () => Promise<{ error: any }>;
  signOut: () => Promise<{ error: any }>;
  resetPassword: (email: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [authDisabled, setAuthDisabled] = useState(false);

  useEffect(() => {
    console.log('AuthProvider initializing...');
    
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    
    console.log('Supabase URL:', supabaseUrl || 'MISSING');
    console.log('Supabase key exists:', !!supabaseKey);
    
    if (!supabaseUrl || !supabaseKey) {
      console.warn('⚠️ Supabase environment variables not found - running in local-only mode');
      setAuthDisabled(true);
      setLoading(false);
      return;
    }
    
    const timeout = setTimeout(() => {
      console.warn('Auth loading timeout - forcing load complete');
      setLoading(false);
    }, 5000);

    const initAuth = async () => {
      try {
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          (_event, session) => {
            console.log('Auth state changed:', _event, 'User:', session?.user?.email);
            setSession(session);
            setUser(session?.user ?? null);
          }
        );

        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          setAuthDisabled(true);
        } else {
          console.log('Initial session check:', session?.user?.email || 'No user');
          setSession(session);
          setUser(session?.user ?? null);
        }
        
        setLoading(false);
        clearTimeout(timeout);

        return () => {
          subscription.unsubscribe();
        };
      } catch (error) {
        console.error('Auth initialization failed:', error);
        console.warn('Running in local-only mode due to auth error');
        setAuthDisabled(true);
        setLoading(false);
        clearTimeout(timeout);
      }
    };

    const cleanup = initAuth();

    return () => {
      clearTimeout(timeout);
      cleanup?.then(unsub => unsub?.());
    };
  }, []);

  const signUp = async (email: string, password: string, metadata?: { full_name?: string; institution?: string; year_of_study?: string }) => {
    if (authDisabled) {
      return { error: { message: 'Authentication is disabled - Supabase not configured' } };
    }
    
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: metadata || {}
        }
      });
      
      return { error };
    } catch (error) {
      console.error('SignUp error:', error);
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    if (authDisabled) {
      return { error: { message: 'Authentication is disabled - Supabase not configured' } };
    }
    
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      return { error };
    } catch (error) {
      console.error('SignIn error:', error);
      return { error };
    }
  };

  const signInWithGoogle = async () => {
    if (authDisabled) {
      return { error: { message: 'Authentication is disabled - Supabase not configured' } };
    }
    
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/`
        }
      });
      return { error };
    } catch (error) {
      console.error('Google SignIn error:', error);
      return { error };
    }
  };

  const signOut = async () => {
    if (authDisabled) {
      return { error: null };
    }
    
    try {
      const { error } = await supabase.auth.signOut();
      return { error };
    } catch (error) {
      console.error('SignOut error:', error);
      return { error };
    }
  };

  const resetPassword = async (email: string) => {
    if (authDisabled) {
      return { error: { message: 'Authentication is disabled - Supabase not configured' } };
    }
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`
      });
      return { error };
    } catch (error) {
      console.error('Reset password error:', error);
      return { error };
    }
  };

  const value = {
    user,
    session,
    loading,
    authDisabled,
    signUp,
    signIn,
    signInWithGoogle,
    signOut,
    resetPassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

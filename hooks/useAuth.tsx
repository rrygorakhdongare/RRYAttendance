import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { UserProfile } from '../types';

interface AuthContextType {
  session: Session | null;
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  profileError: string | null;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        setLoading(true);
        setProfileError(null);
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          // Check if employees table exists and has data
          const { data: profileData, error: profileFetchError } = await supabase
            .from('employees')
            .select('*')
            .eq('id', session.user.id);

          if (profileFetchError) {
            // If table doesn't exist or other error, assume setup needed
            if (profileFetchError.code === 'PGRST116' || profileFetchError.message.includes('relation "public.employees" does not exist')) {
              setProfileError("Database not set up. Please visit /setup to initialize the application.");
            } else {
              console.error('Error fetching profile:', profileFetchError);
              setProfileError(profileFetchError.message);
            }
            setUserProfile(null);
          } else if (profileData && profileData.length > 0) {
            setUserProfile(profileData[0]); // Gracefully handle duplicates by taking the first profile.
          } else {
            // No profile found - this could be first user or setup needed
            setProfileError("No user profile found. If this is your first time, please visit /setup to create an admin account.");
            setUserProfile(null);
          }
        }
      } catch (error: any) {
        console.error("Error in session fetching:", error);
        setProfileError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        setProfileError(null);
        
        if (currentUser) {
           // Changed .single() to a regular query to handle potential duplicate profiles.
           const { data: profileData, error: profileFetchError } = await supabase
            .from('employees')
            .select('*')
            .eq('id', currentUser.id);
            
          if (profileFetchError) {
            console.error('Error fetching profile on auth change:', profileFetchError);
            setProfileError(profileFetchError.message);
            setUserProfile(null);
          } else if (profileData && profileData.length > 0) {
            setUserProfile(profileData[0]); // Take the first profile if multiples exist.
          } else {
            setUserProfile(null); // No profile found on auth state change (e.g., page refresh) is not necessarily an error.
          }
        } else {
            setUserProfile(null);
        }
        
        if (loading) setLoading(false);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUserProfile(null);
    setProfileError(null);
    sessionStorage.removeItem('loginSuccessMessageShown');
  };

  const value = {
    session,
    user,
    userProfile,
    loading,
    profileError,
    signOut
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
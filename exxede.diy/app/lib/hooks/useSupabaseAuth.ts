import { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { supabaseStore, initializeSession } from '../stores/supabase';
import {
  signUp,
  signIn,
  signInWithGoogle,
  signOutUser,
  resetPassword,
  getUserProfile,
  updateUserProfile,
  getAuthErrorMessage,
  onAuthStateChange,
  type UserProfile,
} from '../supabase/auth';
import { useLanguage } from './useLanguage';

export interface AuthState {
  user: any | null;
  userProfile: UserProfile | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

export const useSupabaseAuth = () => {
  const supabaseState = useStore(supabaseStore);
  const { language } = useLanguage();

  const [authState, setAuthState] = useState<AuthState>({
    user: supabaseState.user,
    userProfile: null,
    loading: supabaseState.isLoading,
    error: supabaseState.authError,
    isAuthenticated: supabaseState.isAuthenticated,
  });

  // Sync with Supabase store
  useEffect(() => {
    const loadUserProfile = async () => {
      if (supabaseState.user && !authState.userProfile) {
        try {
          const profile = await getUserProfile(supabaseState.user.id);
          setAuthState((prev) => ({ ...prev, userProfile: profile }));
        } catch (error) {
          console.error('Failed to load user profile:', error);
        }
      }
    };

    setAuthState((prev) => ({
      ...prev,
      user: supabaseState.user,
      loading: supabaseState.isLoading,
      error: supabaseState.authError,
      isAuthenticated: supabaseState.isAuthenticated,
    }));

    loadUserProfile();
  }, [supabaseState.user, supabaseState.isLoading, supabaseState.authError, supabaseState.isAuthenticated]);

  // Initialize session on mount
  useEffect(() => {
    initializeSession();
  }, []);

  // Set up auth state listener
  useEffect(() => {
    const { data } = onAuthStateChange(async (user) => {
      if (user) {
        // User is signed in
        const userProfile = await getUserProfile(user.id);
        setAuthState((prev) => ({
          ...prev,
          user,
          userProfile,
          isAuthenticated: true,
        }));
      } else {
        // User is signed out
        setAuthState((prev) => ({
          ...prev,
          user: null,
          userProfile: null,
          isAuthenticated: false,
        }));
      }
    });

    return () => {
      data?.subscription?.unsubscribe();
    };
  }, []);

  const handleSignUp = async (email: string, password: string, displayName: string) => {
    try {
      const { user, userProfile } = await signUp(email, password, displayName);

      setAuthState((prev) => ({
        ...prev,
        user,
        userProfile,
        error: null,
      }));

      return { success: true, user, userProfile };
    } catch (error: any) {
      const errorMessage = getAuthErrorMessage(error, language);
      setAuthState((prev) => ({ ...prev, error: errorMessage }));

      return { success: false, error: errorMessage };
    }
  };

  const handleSignIn = async (email: string, password: string) => {
    try {
      const user = await signIn(email, password);
      const userProfile = await getUserProfile(user.id);

      setAuthState((prev) => ({
        ...prev,
        user,
        userProfile,
        error: null,
      }));

      return { success: true, user, userProfile };
    } catch (error: any) {
      const errorMessage = getAuthErrorMessage(error, language);
      setAuthState((prev) => ({ ...prev, error: errorMessage }));

      return { success: false, error: errorMessage };
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      const userProfile = await getUserProfile(user.id);

      setAuthState((prev) => ({
        ...prev,
        user,
        userProfile,
        error: null,
      }));

      return { success: true, user, userProfile };
    } catch (error: any) {
      const errorMessage = getAuthErrorMessage(error, language);
      setAuthState((prev) => ({ ...prev, error: errorMessage }));

      return { success: false, error: errorMessage };
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();

      setAuthState((prev) => ({
        ...prev,
        user: null,
        userProfile: null,
        isAuthenticated: false,
        error: null,
      }));

      return { success: true };
    } catch (error: any) {
      const errorMessage = getAuthErrorMessage(error, language);
      setAuthState((prev) => ({ ...prev, error: errorMessage }));

      return { success: false, error: errorMessage };
    }
  };

  const handlePasswordReset = async (email: string) => {
    try {
      await resetPassword(email);

      setAuthState((prev) => ({ ...prev, error: null }));

      return { success: true };
    } catch (error: any) {
      const errorMessage = getAuthErrorMessage(error, language);
      setAuthState((prev) => ({ ...prev, error: errorMessage }));

      return { success: false, error: errorMessage };
    }
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!authState.user) {
      return { success: false, error: 'No user logged in' };
    }

    try {
      await updateUserProfile(authState.user.id, updates);

      const updatedProfile = await getUserProfile(authState.user.id);

      setAuthState((prev) => ({
        ...prev,
        userProfile: updatedProfile,
        error: null,
      }));

      return { success: true, userProfile: updatedProfile };
    } catch (error: any) {
      const errorMessage = getAuthErrorMessage(error, language);
      setAuthState((prev) => ({ ...prev, error: errorMessage }));

      return { success: false, error: errorMessage };
    }
  };

  const clearError = () => {
    setAuthState((prev) => ({ ...prev, error: null }));
  };

  return {
    user: authState.user,
    userProfile: authState.userProfile,
    loading: authState.loading,
    error: authState.error,
    isAuthenticated: authState.isAuthenticated,
    signUp: handleSignUp,
    signIn: handleSignIn,
    signInWithGoogle: handleGoogleSignIn,
    signOut: handleSignOut,
    resetPassword: handlePasswordReset,
    updateProfile: handleUpdateProfile,
    clearError,
  };
};

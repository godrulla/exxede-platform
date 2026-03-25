import { supabaseStore, type SupabaseUser, type SupabaseSession } from '../stores/supabase';
import { setUser, setSession, setAuthLoading, setAuthError, clearAuthError } from '../stores/supabase';

export interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: Date;
  lastLoginAt: Date;
  settings: {
    theme: 'light' | 'dark' | 'system';
    language: 'es' | 'en';
    aiProvider: string;
    preferredModel: string;
  };
  subscription: {
    tier: 'free' | 'pro' | 'enterprise';
    features: string[];
    expiresAt?: Date;
  };
}

/*
 * Mock Supabase client for development
 * In production, this would be replaced with actual Supabase client
 */
const mockSupabaseClient = {
  auth: {
    signUp: async (credentials: { email: string; password: string; options?: any }) => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const user: SupabaseUser = {
        id: `user-${Date.now()}`,
        email: credentials.email,
        user_metadata: credentials.options?.data || {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_sign_in_at: new Date().toISOString(),
        email_confirmed_at: new Date().toISOString(),
      };

      const session: SupabaseSession = {
        access_token: `token-${Date.now()}`,
        refresh_token: `refresh-${Date.now()}`,
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user,
      };

      return { data: { user, session }, error: null };
    },

    signInWithPassword: async (credentials: { email: string; password: string }) => {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const user: SupabaseUser = {
        id: `user-${Date.now()}`,
        email: credentials.email,
        user_metadata: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_sign_in_at: new Date().toISOString(),
        email_confirmed_at: new Date().toISOString(),
      };

      const session: SupabaseSession = {
        access_token: `token-${Date.now()}`,
        refresh_token: `refresh-${Date.now()}`,
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user,
      };

      return { data: { user, session }, error: null };
    },

    signInWithOAuth: async (provider: { provider: string; options?: any }) => {
      // Simulate OAuth flow
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const user: SupabaseUser = {
        id: `user-${Date.now()}`,
        email: `user@${provider.provider}.com`,
        user_metadata: { provider: provider.provider },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        last_sign_in_at: new Date().toISOString(),
        email_confirmed_at: new Date().toISOString(),
      };

      const session: SupabaseSession = {
        access_token: `token-${Date.now()}`,
        refresh_token: `refresh-${Date.now()}`,
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user,
      };

      return { data: { user, session }, error: null };
    },

    signOut: async () => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return { error: null };
    },

    resetPasswordForEmail: async (email: string) => {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return { error: null };
    },

    onAuthStateChange: (callback: (event: string, session: SupabaseSession | null) => void) => {
      // Simulate auth state listener
      return {
        data: { subscription: { unsubscribe: () => {} } },
      };
    },
  },
};

// Auth state management
export const onAuthStateChange = (callback: (user: SupabaseUser | null) => void) => {
  const { auth } = mockSupabaseClient;

  return auth.onAuthStateChange((event, session) => {
    callback(session?.user || null);
  });
};

// Sign up with email and password
export const signUp = async (email: string, password: string, displayName: string) => {
  try {
    setAuthLoading(true);
    clearAuthError();

    const { data, error } = await mockSupabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          displayName,
        },
      },
    });

    if (error) {
      throw error;
    }

    const { user, session } = data;

    // Create user profile
    const userProfile: UserProfile = {
      id: `profile-${Date.now()}`,
      user_id: user.id,
      email: user.email!,
      displayName,
      photoURL: undefined,
      createdAt: new Date(),
      lastLoginAt: new Date(),
      settings: {
        theme: 'dark',
        language: 'es',
        aiProvider: 'anthropic',
        preferredModel: 'claude-3-sonnet',
      },
      subscription: {
        tier: 'free',
        features: ['basic-chat', 'file-management', 'terminal-access'],
      },
    };

    setUser(user);
    setSession(session);
    setAuthLoading(false);

    return { user, userProfile };
  } catch (error) {
    console.error('Sign up error:', error);
    setAuthError(getAuthErrorMessage(error));
    setAuthLoading(false);
    throw error;
  }
};

// Sign in with email and password
export const signIn = async (email: string, password: string) => {
  try {
    setAuthLoading(true);
    clearAuthError();

    const { data, error } = await mockSupabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw error;
    }

    const { user, session } = data;

    setUser(user);
    setSession(session);
    setAuthLoading(false);

    return user;
  } catch (error) {
    console.error('Sign in error:', error);
    setAuthError(getAuthErrorMessage(error));
    setAuthLoading(false);
    throw error;
  }
};

// Sign in with Google
export const signInWithGoogle = async () => {
  try {
    setAuthLoading(true);
    clearAuthError();

    const { data, error } = await mockSupabaseClient.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
      },
    });

    if (error) {
      throw error;
    }

    const { user, session } = data;

    setUser(user);
    setSession(session);
    setAuthLoading(false);

    return user;
  } catch (error) {
    console.error('Google sign in error:', error);
    setAuthError(getAuthErrorMessage(error));
    setAuthLoading(false);
    throw error;
  }
};

// Sign out
export const signOutUser = async () => {
  try {
    setAuthLoading(true);
    clearAuthError();

    const { error } = await mockSupabaseClient.auth.signOut();

    if (error) {
      throw error;
    }

    setUser(null);
    setSession(null);
    setAuthLoading(false);
  } catch (error) {
    console.error('Sign out error:', error);
    setAuthError(getAuthErrorMessage(error));
    setAuthLoading(false);
    throw error;
  }
};

// Reset password
export const resetPassword = async (email: string) => {
  try {
    setAuthLoading(true);
    clearAuthError();

    const { error } = await mockSupabaseClient.auth.resetPasswordForEmail(email);

    if (error) {
      throw error;
    }

    setAuthLoading(false);
  } catch (error) {
    console.error('Reset password error:', error);
    setAuthError(getAuthErrorMessage(error));
    setAuthLoading(false);
    throw error;
  }
};

// Get user profile (mock implementation)
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Mock user profile
    const userProfile: UserProfile = {
      id: `profile-${uid}`,
      user_id: uid,
      email: 'user@example.com',
      displayName: 'Usuario Demo',
      photoURL: undefined,
      createdAt: new Date(),
      lastLoginAt: new Date(),
      settings: {
        theme: 'dark',
        language: 'es',
        aiProvider: 'anthropic',
        preferredModel: 'claude-3-sonnet',
      },
      subscription: {
        tier: 'free',
        features: ['basic-chat', 'file-management', 'terminal-access'],
      },
    };

    return userProfile;
  } catch (error) {
    console.error('Get user profile error:', error);
    return null;
  }
};

// Update user profile (mock implementation)
export const updateUserProfile = async (uid: string, updates: Partial<UserProfile>) => {
  try {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 500));

    // In real implementation, this would update the Supabase database
    console.log('Updating user profile:', uid, updates);
  } catch (error) {
    console.error('Update user profile error:', error);
    throw error;
  }
};

// Get current user from store
export const getCurrentUser = () => {
  const state = supabaseStore.get();
  return state.user;
};

// Helper function to handle auth errors
export const getAuthErrorMessage = (error: any, language: 'es' | 'en' = 'es'): string => {
  const errorMessages = {
    es: {
      'auth/user-not-found': 'Usuario no encontrado',
      'auth/wrong-password': 'Contraseña incorrecta',
      'auth/email-already-in-use': 'El email ya está en uso',
      'auth/weak-password': 'La contraseña es muy débil',
      'auth/invalid-email': 'Email inválido',
      'auth/network-request-failed': 'Error de conexión a internet',
      'auth/too-many-requests': 'Demasiados intentos. Inténtalo más tarde',
      'auth/popup-closed-by-user': 'Ventana cerrada por el usuario',
      'auth/cancelled-popup-request': 'Operación cancelada',
      invalid_credentials: 'Credenciales inválidas',
      email_not_confirmed: 'Email no confirmado',
      signup_disabled: 'Registro deshabilitado',
      default: 'Error de autenticación',
    },
    en: {
      'auth/user-not-found': 'User not found',
      'auth/wrong-password': 'Wrong password',
      'auth/email-already-in-use': 'Email already in use',
      'auth/weak-password': 'Password is too weak',
      'auth/invalid-email': 'Invalid email',
      'auth/network-request-failed': 'Network error',
      'auth/too-many-requests': 'Too many requests. Try again later',
      'auth/popup-closed-by-user': 'Popup closed by user',
      'auth/cancelled-popup-request': 'Operation cancelled',
      invalid_credentials: 'Invalid credentials',
      email_not_confirmed: 'Email not confirmed',
      signup_disabled: 'Signup disabled',
      default: 'Authentication error',
    },
  };

  const messages = errorMessages[language];
  const errorCode = error?.message || error?.code || 'default';

  return messages[errorCode as keyof typeof messages] || messages.default;
};

import { atom } from 'nanostores';

// Session storage keys
const SUPABASE_SESSION_KEY = 'exxede-supabase-session';
const SUPABASE_USER_KEY = 'exxede-supabase-user';

// Helper functions for localStorage
const getStoredSession = (): SupabaseSession | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const stored = localStorage.getItem(SUPABASE_SESSION_KEY);

    if (!stored) {
      return null;
    }

    const session = JSON.parse(stored);

    // Check if session is expired
    if (session.expires_at && Date.now() / 1000 > session.expires_at) {
      localStorage.removeItem(SUPABASE_SESSION_KEY);
      localStorage.removeItem(SUPABASE_USER_KEY);

      return null;
    }

    return session;
  } catch (error) {
    console.error('Failed to parse stored session:', error);
    localStorage.removeItem(SUPABASE_SESSION_KEY);
    localStorage.removeItem(SUPABASE_USER_KEY);

    return null;
  }
};

const getStoredUser = (): SupabaseUser | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const stored = localStorage.getItem(SUPABASE_USER_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch (error) {
    console.error('Failed to parse stored user:', error);
    localStorage.removeItem(SUPABASE_USER_KEY);

    return null;
  }
};

const storeSession = (session: SupabaseSession | null): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (session) {
      localStorage.setItem(SUPABASE_SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SUPABASE_SESSION_KEY);
    }
  } catch (error) {
    console.error('Failed to store session:', error);
  }
};

const storeUser = (user: SupabaseUser | null): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    if (user) {
      localStorage.setItem(SUPABASE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SUPABASE_USER_KEY);
    }
  } catch (error) {
    console.error('Failed to store user:', error);
  }
};

// Supabase Store for Exxede.diy
export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
  projectRef?: string;
}

export interface SupabaseUser {
  id: string;
  email?: string;
  phone?: string;
  user_metadata?: Record<string, any>;
  app_metadata?: Record<string, any>;
  created_at?: string;
  updated_at?: string;
  last_sign_in_at?: string;
  email_confirmed_at?: string;
  phone_confirmed_at?: string;
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expires_at?: number;
  token_type: string;
  user: SupabaseUser;
}

export interface SupabaseState {
  // Connection
  isConnected: boolean;
  isInitialized: boolean;
  config: SupabaseConfig | null;

  // Authentication
  user: SupabaseUser | null;
  session: SupabaseSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // Database
  isOnline: boolean;
  lastSync: Date | null;
  pendingChanges: any[];

  // Real-time
  subscriptions: string[];

  // Error handling
  connectionError: string | null;
  authError: string | null;
  lastError: string | null;

  // Features
  enableRealtime: boolean;
  enableOfflineMode: boolean;
  autoSync: boolean;
}

// Create default state with persistence
const createDefaultSupabaseState = (): SupabaseState => {
  const storedSession = getStoredSession();
  const storedUser = getStoredUser();

  return {
    // Connection
    isConnected: false,
    isInitialized: false,
    config: null,

    // Authentication - restore from localStorage
    user: storedUser,
    session: storedSession,
    isAuthenticated: storedSession !== null && storedUser !== null,
    isLoading: false,

    // Database
    isOnline: false,
    lastSync: null,
    pendingChanges: [],

    // Real-time
    subscriptions: [],

    // Error handling
    connectionError: null,
    authError: null,
    lastError: null,

    // Features
    enableRealtime: true,
    enableOfflineMode: true,
    autoSync: true,
  };
};

// Default Supabase state
const defaultSupabaseState: SupabaseState = createDefaultSupabaseState();

// Store atom
export const supabaseStore = atom<SupabaseState>(defaultSupabaseState);

// Initialize session from localStorage
export function initializeSession(): void {
  const storedSession = getStoredSession();
  const storedUser = getStoredUser();

  if (storedSession && storedUser) {
    const state = supabaseStore.get();
    supabaseStore.set({
      ...state,
      user: storedUser,
      session: storedSession,
      isAuthenticated: true,
      authError: null,
    });
  }
}

// Connection management
export function initializeSupabase(config: SupabaseConfig): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    config,
    isInitialized: true,
    connectionError: null,
  });
}

export function setConnectionStatus(isConnected: boolean): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    isConnected,
    isOnline: isConnected,
    connectionError: isConnected ? null : state.connectionError,
  });
}

export function setConnectionError(error: string): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    connectionError: error,
    lastError: error,
    isConnected: false,
    isOnline: false,
  });
}

// Authentication
export function setUser(user: SupabaseUser | null): void {
  const state = supabaseStore.get();

  // Store in localStorage
  storeUser(user);

  supabaseStore.set({
    ...state,
    user,
    isAuthenticated: user !== null,
    authError: null,
  });
}

export function setSession(session: SupabaseSession | null): void {
  const state = supabaseStore.get();

  // Store in localStorage
  storeSession(session);
  storeUser(session?.user || null);

  supabaseStore.set({
    ...state,
    session,
    user: session?.user || null,
    isAuthenticated: session !== null,
    authError: null,
  });
}

export function setAuthLoading(isLoading: boolean): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    isLoading,
  });
}

export function setAuthError(error: string | null): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    authError: error,
    lastError: error,
    isLoading: false,
  });
}

export function clearAuthError(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    authError: null,
  });
}

// Database operations
export function setLastSync(date: Date): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    lastSync: date,
  });
}

export function addPendingChange(change: any): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    pendingChanges: [...state.pendingChanges, change],
  });
}

export function removePendingChange(changeId: string): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    pendingChanges: state.pendingChanges.filter((c) => c.id !== changeId),
  });
}

export function clearPendingChanges(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    pendingChanges: [],
  });
}

// Real-time subscriptions
export function addSubscription(channelName: string): void {
  const state = supabaseStore.get();

  if (!state.subscriptions.includes(channelName)) {
    supabaseStore.set({
      ...state,
      subscriptions: [...state.subscriptions, channelName],
    });
  }
}

export function removeSubscription(channelName: string): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    subscriptions: state.subscriptions.filter((s) => s !== channelName),
  });
}

export function clearSubscriptions(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    subscriptions: [],
  });
}

// Feature toggles
export function toggleRealtime(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    enableRealtime: !state.enableRealtime,
  });
}

export function toggleOfflineMode(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    enableOfflineMode: !state.enableOfflineMode,
  });
}

export function toggleAutoSync(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    autoSync: !state.autoSync,
  });
}

// Utility functions
export function isConfigured(): boolean {
  const state = supabaseStore.get();
  return state.config !== null && state.isInitialized;
}

export function isSessionValid(): boolean {
  const state = supabaseStore.get();

  if (!state.session) {
    return false;
  }

  const now = Date.now() / 1000;
  const expiresAt = state.session.expires_at;

  return expiresAt ? expiresAt > now : true;
}

export function getTimeUntilExpiry(): number {
  const state = supabaseStore.get();

  if (!state.session?.expires_at) {
    return 0;
  }

  const now = Date.now() / 1000;

  return Math.max(0, state.session.expires_at - now);
}

export function hasPendingChanges(): boolean {
  const state = supabaseStore.get();
  return state.pendingChanges.length > 0;
}

export function getConnectionStatus(): 'connected' | 'disconnected' | 'error' | 'uninitialized' {
  const state = supabaseStore.get();

  if (!state.isInitialized) {
    return 'uninitialized';
  }

  if (state.connectionError) {
    return 'error';
  }

  if (state.isConnected) {
    return 'connected';
  }

  return 'disconnected';
}

// Error management
export function clearAllErrors(): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    connectionError: null,
    authError: null,
    lastError: null,
  });
}

export function setLastError(error: string): void {
  const state = supabaseStore.get();
  supabaseStore.set({
    ...state,
    lastError: error,
  });
}

// Reset state
export function resetSupabaseState(): void {
  supabaseStore.set(defaultSupabaseState);
}

// Sign out
export function signOut(): void {
  const state = supabaseStore.get();

  // Clear localStorage
  storeUser(null);
  storeSession(null);

  supabaseStore.set({
    ...state,
    user: null,
    session: null,
    isAuthenticated: false,
    authError: null,
    pendingChanges: [],
  });
}

// Data models for common Supabase operations
export interface ProjectData {
  id: string;
  name: string;
  description?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  data: any;
}

export interface UserProfile {
  id: string;
  user_id: string;
  display_name?: string;
  avatar_url?: string;
  plan: 'free' | 'pro' | 'enterprise';
  settings: any;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  metadata: any;
  created_at: string;
}

// Type guards
export function isSupabaseUser(user: any): user is SupabaseUser {
  return user && typeof user === 'object' && typeof user.id === 'string';
}

export function isSupabaseSession(session: any): session is SupabaseSession {
  return (
    session && typeof session === 'object' && typeof session.access_token === 'string' && isSupabaseUser(session.user)
  );
}

// Additional exports for hook compatibility
export interface SupabaseConnectionState {
  user: SupabaseUser | null;
  token: string;
  selectedProjectId?: string;
  project?: any;
  credentials?: any;
}

const defaultConnectionState: SupabaseConnectionState = {
  user: null,
  token: '',
  selectedProjectId: undefined,
  project: undefined,
  credentials: undefined,
};

export const supabaseConnection = atom<SupabaseConnectionState>(defaultConnectionState);
export const isConnecting = atom(false);
export const isFetchingStats = atom(false);
export const isFetchingApiKeys = atom(false);

export function updateSupabaseConnection(updates: Partial<SupabaseConnectionState>): void {
  supabaseConnection.set({
    ...supabaseConnection.get(),
    ...updates,
  });
}

export async function fetchProjectApiKeys(projectId: string, token: string): Promise<any> {
  try {
    isFetchingApiKeys.set(true);
    // Stub implementation - would normally fetch from Supabase
    const apiKeys = {
      OPENAI_API_KEY: '',
      ANTHROPIC_API_KEY: '',
      // ... other keys
    };
    return apiKeys;
  } catch (error) {
    console.error('Failed to fetch project API keys:', error);
    throw error;
  } finally {
    isFetchingApiKeys.set(false);
  }
}

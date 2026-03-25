/*
 * Type Definitions Index for Exxede.diy
 * Central export point for all type definitions
 */

// LLM & AI Model Types
export * from './llm';
export * from './model';

// Template Types
export * from './template';

// Terminal Types
export * from './terminal';

// Re-export common types for convenience
export type {

  // LLM types
  LLMProvider,
  LLMConfig,

  // API types
  ApiResponse,
  NetworkRequest,
  NetworkResponse,

  // AI Model types
  AIModel,
  ModelProvider,
  ModelConfiguration,
  ModelUsage,
  ModelPerformance,
  ModelResponse,
  StreamingResponse,
  ModelIdentifier,

  // Template types
  Template,
  TemplateCategory,
  TemplateVariable,
  TemplateFile,
  TemplateCreationRequest,
  TemplateGenerationContext,
  TemplateGenerationResult,

  // Terminal types
  Terminal,
  TerminalStatus,
  TerminalConfig,
  TerminalTheme,
  TerminalSession,
  TerminalInput,
  TerminalOutput,
  TerminalHistory,
  TerminalCommand,
  TerminalManager,
} from './';

// Common utility types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface SortOptions {
  field: string;
  direction: 'asc' | 'desc';
}

export interface FilterOptions {
  [key: string]: any;
}

export interface SearchOptions {
  query?: string;
  filters?: FilterOptions;
  sort?: SortOptions;
  pagination?: {
    page: number;
    limit: number;
  };
}

// Event types
export interface BaseEvent {
  id: string;
  type: string;
  timestamp: Date;
  source: string;
  userId?: string;
}

export interface ErrorEvent extends BaseEvent {
  type: 'error';
  error: {
    message: string;
    code?: string;
    stack?: string;
  };
  context?: any;
}

export interface UserEvent extends BaseEvent {
  type: 'user_action';
  action: string;
  target?: string;
  metadata?: any;
}

export interface SystemEvent extends BaseEvent {
  type: 'system';
  event: string;
  details?: any;
}

// Validation types
export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings?: string[];
}

export interface ValidationError {
  field: string;
  message: string;
  code?: string;
  value?: any;
}

// Configuration types
export interface AppConfig {
  apiUrl: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  features: Record<string, boolean>;
  limits: {
    maxFileSize: number;
    maxProjects: number;
    maxTokens: number;
  };
}

// User types
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  role: 'user' | 'admin' | 'moderator';
  permissions: string[];
  preferences: UserPreferences;
  subscription?: {
    plan: string;
    status: string;
    expiresAt?: Date;
  };
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  notifications: {
    email: boolean;
    push: boolean;
    inApp: boolean;
  };
  editor: {
    fontSize: number;
    fontFamily: string;
    tabSize: number;
    wordWrap: boolean;
    theme: string;
  };
}

// File system types
export interface FileSystemItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  lastModified?: Date;
  permissions?: FilePermissions;
  content?: string;
  encoding?: 'utf8' | 'base64' | 'binary';
}

export interface FilePermissions {
  read: boolean;
  write: boolean;
  execute: boolean;
}

export interface DirectoryListing {
  path: string;
  items: FileSystemItem[];
  total: number;
  hasMore: boolean;
}

// Project types (complementary to workbench store)
export interface ProjectMetadata {
  id: string;
  name: string;
  description?: string;
  tags: string[];
  category: string;
  language: string;
  framework?: string;
  version: string;
  author?: {
    name: string;
    email?: string;
  };
  license?: string;
  repository?: {
    url: string;
    type: 'git' | 'svn' | 'mercurial';
  };
  homepage?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Network types
export interface NetworkRequest {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
  retries?: number;
}

export interface NetworkResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  data: any;
  duration: number;
  timestamp: Date;
}

// Storage types
export interface StorageItem {
  key: string;
  value: any;
  expiry?: Date;
  metadata?: {
    size: number;
    type: string;
    compressed: boolean;
  };
}

// Analytics types
export interface AnalyticsEvent {
  event: string;
  properties?: Record<string, any>;
  userId?: string;
  sessionId?: string;
  timestamp: Date;
}

export interface AnalyticsMetrics {
  pageViews: number;
  uniqueUsers: number;
  sessions: number;
  averageSessionDuration: number;
  bounceRate: number;
  topPages: Array<{
    path: string;
    views: number;
  }>;
  topEvents: Array<{
    event: string;
    count: number;
  }>;
}

// Security types
export interface SecurityContext {
  userId?: string;
  sessionId: string;
  permissions: string[];
  roles: string[];
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

export interface AccessToken {
  token: string;
  type: 'bearer' | 'basic' | 'api_key';
  expiresAt?: Date;
  scopes?: string[];
  metadata?: Record<string, any>;
}

// Notification types
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  read: boolean;
  actions?: NotificationAction[];
  createdAt: Date;
  expiresAt?: Date;
}

export interface NotificationAction {
  id: string;
  label: string;
  action: string;
  style?: 'primary' | 'secondary' | 'danger';
}

// Theme types
export interface Theme {
  id: string;
  name: string;
  type: 'light' | 'dark';
  colors: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    error: string;
    warning: string;
    success: string;
    info: string;
  };
  shadows: {
    small: string;
    medium: string;
    large: string;
  };
  typography: {
    fontFamily: string;
    fontSize: {
      small: string;
      medium: string;
      large: string;
    };
    fontWeight: {
      normal: number;
      medium: number;
      bold: number;
    };
  };
  spacing: {
    small: string;
    medium: string;
    large: string;
  };
  borderRadius: {
    small: string;
    medium: string;
    large: string;
  };
}

// Utility type helpers
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredKeys<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};
export type DeepRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? DeepRequired<T[P]> : T[P];
};

// Promise utility types
export type PromiseResult<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
    };

export type AsyncResult<T, E = Error> = Promise<{
  success: boolean;
  data?: T;
  error?: E;
}>;

// State management types
export interface StoreAction<T = any> {
  type: string;
  payload?: T;
  meta?: Record<string, any>;
}

export interface StoreState {
  loading: boolean;
  error?: string;
  lastUpdated?: Date;
}

// WebSocket types
export interface WebSocketMessage {
  type: string;
  id?: string;
  data?: any;
  timestamp: Date;
}

export interface WebSocketConnection {
  id: string;
  url: string;
  status: 'connecting' | 'connected' | 'disconnected' | 'error';
  reconnectAttempts: number;
  lastPing?: Date;
  lastPong?: Date;
}

// Export type constants
export const EVENT_TYPES = {
  ERROR: 'error',
  USER_ACTION: 'user_action',
  SYSTEM: 'system',
} as const;

export const API_METHODS = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  DELETE: 'DELETE',
  PATCH: 'PATCH',
} as const;

export const NOTIFICATION_TYPES = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
} as const;

export const THEME_TYPES = {
  LIGHT: 'light',
  DARK: 'dark',
} as const;

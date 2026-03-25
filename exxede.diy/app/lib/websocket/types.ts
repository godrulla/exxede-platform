// Real-time collaboration types and interfaces

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  color: string; // For cursor and selection highlighting
}

export interface CollaborationSession {
  id: string;
  projectId: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  users: User[];
  isActive: boolean;
}

export interface UserPresence {
  userId: string;
  sessionId: string;
  cursor?: {
    filePath: string;
    line: number;
    column: number;
  };
  selection?: {
    filePath: string;
    startLine: number;
    startColumn: number;
    endLine: number;
    endColumn: number;
  };
  activeFile?: string;
  lastSeen: Date;
  status: 'active' | 'idle' | 'away';
}

export interface FileChange {
  id: string;
  filePath: string;
  type: 'create' | 'update' | 'delete' | 'rename';
  content?: string;
  oldPath?: string; // For rename operations
  userId: string;
  sessionId: string;
  timestamp: Date;
  version: number;
}

export interface FileOperation {
  type: 'insert' | 'delete' | 'retain';
  length?: number;
  content?: string;
  attributes?: Record<string, any>;
}

export interface OperationalTransform {
  id: string;
  filePath: string;
  operations: FileOperation[];
  baseVersion: number;
  userId: string;
  sessionId: string;
  timestamp: Date;
}

export interface CursorPosition {
  userId: string;
  filePath: string;
  line: number;
  column: number;
  color: string;
  userName: string;
  timestamp: Date;
}

export interface FileSelection {
  userId: string;
  filePath: string;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  color: string;
  userName: string;
  timestamp: Date;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  content: string;
  timestamp: Date;
  type: 'message' | 'system' | 'code' | 'file';
  metadata?: {
    filePath?: string;
    language?: string;
    codeContent?: string;
  };
}

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  sessionId: string;
  files: Record<string, string>; // filePath -> content
  timestamp: Date;
  version: number;
  createdBy: string;
}

// WebSocket message types for real-time collaboration
export type CollaborationMessageType = 
  | 'session:join'
  | 'session:leave'
  | 'session:update'
  | 'presence:update'
  | 'cursor:move'
  | 'selection:change'
  | 'file:change'
  | 'file:operation'
  | 'chat:message'
  | 'sync:request'
  | 'sync:response'
  | 'conflict:detected'
  | 'conflict:resolved';

export interface CollaborationMessage {
  type: CollaborationMessageType;
  payload: {
    sessionId: string;
    userId: string;
    data: any;
  };
  timestamp: number;
}

// Session management
export interface SessionJoinRequest {
  sessionId: string;
  userId: string;
  userName: string;
  userColor: string;
  projectId: string;
}

export interface SessionJoinResponse {
  success: boolean;
  session: CollaborationSession;
  currentUsers: UserPresence[];
  projectSnapshot: ProjectSnapshot;
  error?: string;
}

export interface SessionLeaveRequest {
  sessionId: string;
  userId: string;
}

// Presence updates
export interface PresenceUpdateRequest {
  userId: string;
  sessionId: string;
  presence: Partial<UserPresence>;
}

export interface CursorMoveRequest {
  userId: string;
  sessionId: string;
  filePath: string;
  line: number;
  column: number;
}

export interface SelectionChangeRequest {
  userId: string;
  sessionId: string;
  filePath: string;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
}

// File operations
export interface FileChangeRequest {
  sessionId: string;
  userId: string;
  filePath: string;
  type: 'create' | 'update' | 'delete' | 'rename';
  content?: string;
  oldPath?: string;
  version: number;
}

export interface FileOperationRequest {
  sessionId: string;
  userId: string;
  filePath: string;
  operations: FileOperation[];
  baseVersion: number;
}

// Chat
export interface ChatMessageRequest {
  sessionId: string;
  userId: string;
  userName: string;
  content: string;
  type: 'message' | 'code' | 'file';
  metadata?: {
    filePath?: string;
    language?: string;
    codeContent?: string;
  };
}

// Conflict resolution
export interface ConflictDetection {
  filePath: string;
  conflictingOperations: OperationalTransform[];
  baseVersion: number;
  sessionId: string;
}

export interface ConflictResolution {
  filePath: string;
  resolvedContent: string;
  newVersion: number;
  sessionId: string;
  resolvedBy: string;
}

// Sync operations
export interface SyncRequest {
  sessionId: string;
  userId: string;
  lastKnownVersion: number;
}

export interface SyncResponse {
  sessionId: string;
  currentVersion: number;
  changes: FileChange[];
  snapshot?: ProjectSnapshot;
}

// Event handlers for React hooks
export interface CollaborationEventHandlers {
  onUserJoin?: (user: User) => void;
  onUserLeave?: (userId: string) => void;
  onPresenceUpdate?: (presence: UserPresence) => void;
  onCursorMove?: (cursor: CursorPosition) => void;
  onSelectionChange?: (selection: FileSelection) => void;
  onFileChange?: (change: FileChange) => void;
  onFileOperation?: (operation: OperationalTransform) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onConflictDetected?: (conflict: ConflictDetection) => void;
  onConflictResolved?: (resolution: ConflictResolution) => void;
  onSyncUpdate?: (response: SyncResponse) => void;
}

// Configuration
export interface CollaborationConfig {
  maxUsers: number;
  maxFileSize: number;
  syncInterval: number;
  presenceUpdateInterval: number;
  cursorUpdateThrottle: number;
  autoSaveInterval: number;
  conflictResolutionTimeout: number;
  snapshotInterval: number;
}

export const defaultCollaborationConfig: CollaborationConfig = {
  maxUsers: 10,
  maxFileSize: 1024 * 1024, // 1MB
  syncInterval: 5000, // 5 seconds
  presenceUpdateInterval: 1000, // 1 second
  cursorUpdateThrottle: 100, // 100ms
  autoSaveInterval: 30000, // 30 seconds
  conflictResolutionTimeout: 60000, // 1 minute
  snapshotInterval: 300000, // 5 minutes
};
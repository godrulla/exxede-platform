import { WebSocketManager, type WebSocketMessage } from './WebSocketManager';
import { createScopedLogger } from '~/utils/logger';
import type {
  CollaborationSession,
  UserPresence,
  FileChange,
  OperationalTransform,
  CursorPosition,
  FileSelection,
  ChatMessage,
  ProjectSnapshot,
  CollaborationEventHandlers,
  CollaborationConfig,
  SessionJoinRequest,
  SessionJoinResponse,
  User,
  ConflictDetection,
  ConflictResolution,
  SyncResponse,
} from './types';
import { defaultCollaborationConfig } from './types';

const logger = createScopedLogger('CollaborationManager');

export class CollaborationManager {
  private wsManager: WebSocketManager;
  private config: CollaborationConfig;
  private eventHandlers: CollaborationEventHandlers = {};
  
  // Session state
  private currentSession: CollaborationSession | null = null;
  private currentUser: User | null = null;
  private connectedUsers: Map<string, UserPresence> = new Map();
  private fileVersions: Map<string, number> = new Map();
  private pendingOperations: Map<string, OperationalTransform[]> = new Map();
  
  // Timers
  private presenceUpdateTimer: NodeJS.Timeout | null = null;
  private syncTimer: NodeJS.Timeout | null = null;
  private autoSaveTimer: NodeJS.Timeout | null = null;
  private snapshotTimer: NodeJS.Timeout | null = null;

  constructor(wsManager: WebSocketManager, config: Partial<CollaborationConfig> = {}) {
    this.wsManager = wsManager;
    this.config = { ...defaultCollaborationConfig, ...config };
    this.setupWebSocketHandlers();
  }

  /**
   * Join a collaboration session
   */
  async joinSession(sessionId: string, user: User, projectId: string): Promise<SessionJoinResponse> {
    if (this.currentSession) {
      await this.leaveSession();
    }

    const request: SessionJoinRequest = {
      sessionId,
      userId: user.id,
      userName: user.name,
      userColor: user.color,
      projectId,
    };

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Session join timeout'));
      }, 10000);

      const handler = (message: WebSocketMessage) => {
        if (message.type === 'session:join:response') {
          clearTimeout(timeout);
          this.wsManager.off('session:join:response', handler);
          
          const response: SessionJoinResponse = message.payload;
          
          if (response.success) {
            this.currentSession = response.session;
            this.currentUser = user;
            this.startSessionManagement();
            logger.info('Successfully joined session:', sessionId);
          } else {
            logger.error('Failed to join session:', response.error);
          }
          
          resolve(response);
        }
      };

      this.wsManager.on('session:join:response', handler);
      this.wsManager.send('session:join', request);
    });
  }

  /**
   * Leave the current collaboration session
   */
  async leaveSession(): Promise<void> {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    this.stopSessionManagement();

    this.wsManager.send('session:leave', {
      sessionId: this.currentSession.id,
      userId: this.currentUser.id,
    });

    this.currentSession = null;
    this.currentUser = null;
    this.connectedUsers.clear();
    this.fileVersions.clear();
    this.pendingOperations.clear();

    logger.info('Left collaboration session');
  }

  /**
   * Update user presence
   */
  updatePresence(presence: Partial<UserPresence>): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    this.wsManager.send('presence:update', {
      userId: this.currentUser.id,
      sessionId: this.currentSession.id,
      presence,
    });
  }

  /**
   * Update cursor position
   */
  updateCursor(filePath: string, line: number, column: number): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    this.wsManager.send('cursor:move', {
      userId: this.currentUser.id,
      sessionId: this.currentSession.id,
      filePath,
      line,
      column,
    });
  }

  /**
   * Update text selection
   */
  updateSelection(filePath: string, startLine: number, startColumn: number, endLine: number, endColumn: number): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    this.wsManager.send('selection:change', {
      userId: this.currentUser.id,
      sessionId: this.currentSession.id,
      filePath,
      startLine,
      startColumn,
      endLine,
      endColumn,
    });
  }

  /**
   * Send file change
   */
  sendFileChange(filePath: string, type: 'create' | 'update' | 'delete' | 'rename', content?: string, oldPath?: string): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    const version = this.getFileVersion(filePath);

    this.wsManager.send('file:change', {
      sessionId: this.currentSession.id,
      userId: this.currentUser.id,
      filePath,
      type,
      content,
      oldPath,
      version,
    });

    this.incrementFileVersion(filePath);
  }

  /**
   * Send operational transform
   */
  sendOperation(filePath: string, operations: any[], baseVersion: number): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    const transform: OperationalTransform = {
      id: `${this.currentUser.id}-${Date.now()}`,
      filePath,
      operations,
      baseVersion,
      userId: this.currentUser.id,
      sessionId: this.currentSession.id,
      timestamp: new Date(),
    };

    this.wsManager.send('file:operation', transform);
  }

  /**
   * Send chat message
   */
  sendChatMessage(content: string, type: 'message' | 'code' | 'file' = 'message', metadata?: any): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    this.wsManager.send('chat:message', {
      sessionId: this.currentSession.id,
      userId: this.currentUser.id,
      userName: this.currentUser.name,
      content,
      type,
      metadata,
    });
  }

  /**
   * Request sync with server
   */
  requestSync(): void {
    if (!this.currentSession || !this.currentUser) {
      return;
    }

    const lastKnownVersion = Math.max(...Array.from(this.fileVersions.values()), 0);

    this.wsManager.send('sync:request', {
      sessionId: this.currentSession.id,
      userId: this.currentUser.id,
      lastKnownVersion,
    });
  }

  /**
   * Set event handlers
   */
  setEventHandlers(handlers: CollaborationEventHandlers): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  /**
   * Get current session
   */
  getCurrentSession(): CollaborationSession | null {
    return this.currentSession;
  }

  /**
   * Get current user
   */
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  /**
   * Get connected users
   */
  getConnectedUsers(): UserPresence[] {
    return Array.from(this.connectedUsers.values());
  }

  /**
   * Get file version
   */
  getFileVersion(filePath: string): number {
    return this.fileVersions.get(filePath) || 0;
  }

  /**
   * Check if user is connected
   */
  isConnected(): boolean {
    return this.wsManager.isConnected() && this.currentSession !== null;
  }

  /**
   * Destroy collaboration manager
   */
  destroy(): void {
    this.stopSessionManagement();
    this.eventHandlers = {};
    this.connectedUsers.clear();
    this.fileVersions.clear();
    this.pendingOperations.clear();
    logger.info('CollaborationManager destroyed');
  }

  private setupWebSocketHandlers(): void {
    this.wsManager.on('user:join', this.handleUserJoin.bind(this));
    this.wsManager.on('user:leave', this.handleUserLeave.bind(this));
    this.wsManager.on('presence:update', this.handlePresenceUpdate.bind(this));
    this.wsManager.on('cursor:move', this.handleCursorMove.bind(this));
    this.wsManager.on('selection:change', this.handleSelectionChange.bind(this));
    this.wsManager.on('file:change', this.handleFileChange.bind(this));
    this.wsManager.on('file:operation', this.handleFileOperation.bind(this));
    this.wsManager.on('chat:message', this.handleChatMessage.bind(this));
    this.wsManager.on('conflict:detected', this.handleConflictDetected.bind(this));
    this.wsManager.on('conflict:resolved', this.handleConflictResolved.bind(this));
    this.wsManager.on('sync:response', this.handleSyncResponse.bind(this));
  }

  private startSessionManagement(): void {
    // Start presence updates
    this.presenceUpdateTimer = setInterval(() => {
      this.updatePresence({
        lastSeen: new Date(),
        status: 'active',
      });
    }, this.config.presenceUpdateInterval);

    // Start sync timer
    this.syncTimer = setInterval(() => {
      this.requestSync();
    }, this.config.syncInterval);

    // Start auto-save timer
    this.autoSaveTimer = setInterval(() => {
      this.eventHandlers.onFileChange?.({
        id: `autosave-${Date.now()}`,
        filePath: '_autosave',
        type: 'update',
        userId: this.currentUser!.id,
        sessionId: this.currentSession!.id,
        timestamp: new Date(),
        version: 0,
      });
    }, this.config.autoSaveInterval);

    logger.info('Session management started');
  }

  private stopSessionManagement(): void {
    if (this.presenceUpdateTimer) {
      clearInterval(this.presenceUpdateTimer);
      this.presenceUpdateTimer = null;
    }

    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }

    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }

    if (this.snapshotTimer) {
      clearInterval(this.snapshotTimer);
      this.snapshotTimer = null;
    }

    logger.info('Session management stopped');
  }

  private incrementFileVersion(filePath: string): void {
    const currentVersion = this.fileVersions.get(filePath) || 0;
    this.fileVersions.set(filePath, currentVersion + 1);
  }

  // WebSocket message handlers
  private handleUserJoin(message: WebSocketMessage): void {
    const user: User = message.payload;
    this.eventHandlers.onUserJoin?.(user);
    logger.info('User joined:', user.name);
  }

  private handleUserLeave(message: WebSocketMessage): void {
    const { userId } = message.payload;
    this.connectedUsers.delete(userId);
    this.eventHandlers.onUserLeave?.(userId);
    logger.info('User left:', userId);
  }

  private handlePresenceUpdate(message: WebSocketMessage): void {
    const presence: UserPresence = message.payload;
    this.connectedUsers.set(presence.userId, presence);
    this.eventHandlers.onPresenceUpdate?.(presence);
  }

  private handleCursorMove(message: WebSocketMessage): void {
    const cursor: CursorPosition = message.payload;
    this.eventHandlers.onCursorMove?.(cursor);
  }

  private handleSelectionChange(message: WebSocketMessage): void {
    const selection: FileSelection = message.payload;
    this.eventHandlers.onSelectionChange?.(selection);
  }

  private handleFileChange(message: WebSocketMessage): void {
    const change: FileChange = message.payload;
    this.fileVersions.set(change.filePath, change.version);
    this.eventHandlers.onFileChange?.(change);
    logger.info('File changed:', change.filePath, change.type);
  }

  private handleFileOperation(message: WebSocketMessage): void {
    const operation: OperationalTransform = message.payload;
    this.eventHandlers.onFileOperation?.(operation);
    logger.info('File operation:', operation.filePath, operation.operations.length, 'operations');
  }

  private handleChatMessage(message: WebSocketMessage): void {
    const chatMessage: ChatMessage = message.payload;
    this.eventHandlers.onChatMessage?.(chatMessage);
    logger.info('Chat message:', chatMessage.userName, chatMessage.content);
  }

  private handleConflictDetected(message: WebSocketMessage): void {
    const conflict: ConflictDetection = message.payload;
    this.eventHandlers.onConflictDetected?.(conflict);
    logger.warn('Conflict detected:', conflict.filePath);
  }

  private handleConflictResolved(message: WebSocketMessage): void {
    const resolution: ConflictResolution = message.payload;
    this.eventHandlers.onConflictResolved?.(resolution);
    logger.info('Conflict resolved:', resolution.filePath);
  }

  private handleSyncResponse(message: WebSocketMessage): void {
    const response: SyncResponse = message.payload;
    
    // Update file versions
    response.changes.forEach(change => {
      this.fileVersions.set(change.filePath, change.version);
    });

    this.eventHandlers.onSyncUpdate?.(response);
    logger.info('Sync response:', response.changes.length, 'changes');
  }
}
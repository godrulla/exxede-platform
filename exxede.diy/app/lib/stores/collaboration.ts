import { atom, map } from 'nanostores';
import type { WritableAtom } from 'nanostores';
import { WebSocketManager, type WebSocketConfig } from '~/lib/websocket/WebSocketManager';
import { CollaborationManager } from '~/lib/websocket/CollaborationManager';
import type { 
  CollaborationSession, 
  UserPresence, 
  FileChange, 
  ChatMessage,
  CursorPosition,
  FileSelection 
} from '~/lib/websocket/types';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('CollaborationStore');

export interface CollaborationState {
  // Connection state
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;
  lastConnectionAttempt: number | null;
  
  // Session state
  currentSession: CollaborationSession | null;
  sessionId: string | null;
  
  // Users and presence
  connectedUsers: Map<string, UserPresence>;
  currentUser: UserPresence | null;
  
  // Real-time features
  cursors: Map<string, CursorPosition>;
  selections: Map<string, FileSelection>;
  
  // Chat messages
  chatMessages: ChatMessage[];
  unreadCount: number;
  
  // File synchronization
  pendingChanges: FileChange[];
  lastSyncTimestamp: number;
  
  // UI state
  showCollaborationPanel: boolean;
  showUserCursors: boolean;
  showChatNotifications: boolean;
}

class CollaborationStore {
  // Core state atoms
  isConnected: WritableAtom<boolean> = atom(false);
  isConnecting: WritableAtom<boolean> = atom(false);
  connectionError: WritableAtom<string | null> = atom(null);
  lastConnectionAttempt: WritableAtom<number | null> = atom(null);
  
  // Session management
  currentSession: WritableAtom<CollaborationSession | null> = atom(null);
  sessionId: WritableAtom<string | null> = atom(null);
  
  // Users and presence
  connectedUsers = map<UserPresence>();
  currentUser: WritableAtom<UserPresence | null> = atom(null);
  
  // Real-time features
  cursors = map<CursorPosition>();
  selections = map<FileSelection>();
  
  // Chat
  chatMessages: WritableAtom<ChatMessage[]> = atom([]);
  unreadCount: WritableAtom<number> = atom(0);
  
  // File sync
  pendingChanges: WritableAtom<FileChange[]> = atom([]);
  lastSyncTimestamp: WritableAtom<number> = atom(Date.now());
  
  // UI preferences
  showCollaborationPanel: WritableAtom<boolean> = atom(false);
  showUserCursors: WritableAtom<boolean> = atom(true);
  showChatNotifications: WritableAtom<boolean> = atom(true);
  
  // WebSocket and collaboration managers
  private websocketManager: WebSocketManager | null = null;
  private collaborationManager: CollaborationManager | null = null;
  
  constructor() {
    // Initialize with stored preferences
    this.loadPreferences();
    
    // Set up cleanup on page unload
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.disconnect();
      });
    }
  }
  
  // Connection management
  async connect(config?: Partial<WebSocketConfig>): Promise<boolean> {
    try {
      this.isConnecting.set(true);
      this.connectionError.set(null);
      this.lastConnectionAttempt.set(Date.now());
      
      // Initialize WebSocket manager
      this.websocketManager = new WebSocketManager(config);
      
      // Set up event listeners
      this.setupWebSocketListeners();
      
      // Connect
      const connected = await this.websocketManager.connect();
      
      if (connected) {
        // Initialize collaboration manager
        this.collaborationManager = new CollaborationManager(this.websocketManager);
        this.setupCollaborationListeners();
        
        this.isConnected.set(true);
        logger.info('Connected to collaboration server');
        return true;
      } else {
        throw new Error('Failed to establish WebSocket connection');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown connection error';
      this.connectionError.set(errorMessage);
      logger.error('Connection failed:', error);
      return false;
    } finally {
      this.isConnecting.set(false);
    }
  }
  
  disconnect(): void {
    try {
      if (this.collaborationManager) {
        this.collaborationManager.cleanup();
        this.collaborationManager = null;
      }
      
      if (this.websocketManager) {
        this.websocketManager.disconnect();
        this.websocketManager = null;
      }
      
      // Reset state
      this.isConnected.set(false);
      this.isConnecting.set(false);
      this.currentSession.set(null);
      this.sessionId.set(null);
      this.connectedUsers.setKey('clear', undefined as any);
      this.cursors.setKey('clear', undefined as any);
      this.selections.setKey('clear', undefined as any);
      
      logger.info('Disconnected from collaboration server');
    } catch (error) {
      logger.error('Error during disconnect:', error);
    }
  }
  
  // Session management
  async createSession(projectId: string, sessionName: string): Promise<CollaborationSession | null> {
    if (!this.collaborationManager) {
      logger.warn('Cannot create session: not connected');
      return null;
    }
    
    try {
      const session = await this.collaborationManager.createSession(projectId, sessionName);
      this.currentSession.set(session);
      this.sessionId.set(session.id);
      logger.info('Created collaboration session:', session.id);
      return session;
    } catch (error) {
      logger.error('Failed to create session:', error);
      return null;
    }
  }
  
  async joinSession(sessionId: string): Promise<boolean> {
    if (!this.collaborationManager) {
      logger.warn('Cannot join session: not connected');
      return false;
    }
    
    try {
      const success = await this.collaborationManager.joinSession(sessionId);
      if (success) {
        this.sessionId.set(sessionId);
        logger.info('Joined collaboration session:', sessionId);
      }
      return success;
    } catch (error) {
      logger.error('Failed to join session:', error);
      return false;
    }
  }
  
  async leaveSession(): Promise<void> {
    if (!this.collaborationManager || !this.sessionId.get()) {
      return;
    }
    
    try {
      await this.collaborationManager.leaveSession();
      this.currentSession.set(null);
      this.sessionId.set(null);
      this.connectedUsers.setKey('clear', undefined as any);
      logger.info('Left collaboration session');
    } catch (error) {
      logger.error('Failed to leave session:', error);
    }
  }
  
  // File operations
  async syncFileChange(filePath: string, content: string, operation: 'create' | 'update' | 'delete'): Promise<void> {
    if (!this.collaborationManager) {
      // Queue change for when connected
      const change: FileChange = {
        id: crypto.randomUUID(),
        filePath,
        content,
        operation,
        timestamp: Date.now(),
        userId: this.currentUser.get()?.id || 'anonymous',
        checksum: await this.calculateChecksum(content)
      };
      
      const pending = this.pendingChanges.get();
      this.pendingChanges.set([...pending, change]);
      return;
    }
    
    await this.collaborationManager.syncFileChange(filePath, content, operation);
    this.lastSyncTimestamp.set(Date.now());
  }
  
  // Chat operations
  async sendChatMessage(message: string): Promise<void> {
    if (!this.collaborationManager) {
      logger.warn('Cannot send chat message: not connected');
      return;
    }
    
    await this.collaborationManager.sendChatMessage(message);
  }
  
  // Cursor and selection tracking
  updateCursor(filePath: string, line: number, column: number): void {
    if (!this.collaborationManager) return;
    
    this.collaborationManager.updateCursor(filePath, line, column);
  }
  
  updateSelection(filePath: string, startLine: number, startColumn: number, endLine: number, endColumn: number): void {
    if (!this.collaborationManager) return;
    
    this.collaborationManager.updateSelection(filePath, startLine, startColumn, endLine, endColumn);
  }
  
  // UI actions
  toggleCollaborationPanel(): void {
    const current = this.showCollaborationPanel.get();
    this.showCollaborationPanel.set(!current);
    this.savePreferences();
  }
  
  toggleUserCursors(): void {
    const current = this.showUserCursors.get();
    this.showUserCursors.set(!current);
    this.savePreferences();
  }
  
  toggleChatNotifications(): void {
    const current = this.showChatNotifications.get();
    this.showChatNotifications.set(!current);
    this.savePreferences();
  }
  
  markChatAsRead(): void {
    this.unreadCount.set(0);
  }
  
  // Private helpers
  private setupWebSocketListeners(): void {
    if (!this.websocketManager) return;
    
    this.websocketManager.onMessage((message) => {
      logger.debug('WebSocket message received:', message.type);
    });
    
    this.websocketManager.onDisconnect((reason) => {
      this.isConnected.set(false);
      this.connectionError.set(`Disconnected: ${reason}`);
      logger.warn('WebSocket disconnected:', reason);
    });
    
    this.websocketManager.onError((error) => {
      this.connectionError.set(error.message);
      logger.error('WebSocket error:', error);
    });
  }
  
  private setupCollaborationListeners(): void {
    if (!this.collaborationManager) return;
    
    // User presence updates
    this.collaborationManager.onUserJoined((user) => {
      this.connectedUsers.setKey(user.id, user);
      logger.info('User joined:', user.name);
    });
    
    this.collaborationManager.onUserLeft((userId) => {
      this.connectedUsers.setKey(userId, undefined as any);
      this.cursors.setKey(userId, undefined as any);
      this.selections.setKey(userId, undefined as any);
      logger.info('User left:', userId);
    });
    
    // File change events
    this.collaborationManager.onFileChanged((change) => {
      logger.info('File changed:', change.filePath);
      // Emit event for workbench to handle
      window.dispatchEvent(new CustomEvent('collaboration:fileChanged', { detail: change }));
    });
    
    // Chat message events
    this.collaborationManager.onChatMessage((message) => {
      const messages = this.chatMessages.get();
      this.chatMessages.set([...messages, message]);
      
      // Increment unread count if panel is not visible
      if (!this.showCollaborationPanel.get()) {
        this.unreadCount.set(this.unreadCount.get() + 1);
      }
      
      // Show notification if enabled
      if (this.showChatNotifications.get()) {
        this.showChatNotification(message);
      }
    });
    
    // Cursor tracking
    this.collaborationManager.onCursorMoved((userId, cursor) => {
      if (this.showUserCursors.get()) {
        this.cursors.setKey(userId, cursor);
      }
    });
    
    // Selection tracking
    this.collaborationManager.onSelectionChanged((userId, selection) => {
      if (this.showUserCursors.get()) {
        this.selections.setKey(userId, selection);
      }
    });
  }
  
  private async calculateChecksum(content: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }
  
  private showChatNotification(message: ChatMessage): void {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`${message.userName}: ${message.content.substring(0, 50)}${message.content.length > 50 ? '...' : ''}`);
    }
  }
  
  private loadPreferences(): void {
    try {
      const saved = localStorage.getItem('exxede_collaboration_preferences');
      if (saved) {
        const preferences = JSON.parse(saved);
        this.showCollaborationPanel.set(preferences.showCollaborationPanel ?? false);
        this.showUserCursors.set(preferences.showUserCursors ?? true);
        this.showChatNotifications.set(preferences.showChatNotifications ?? true);
      }
    } catch (error) {
      logger.warn('Failed to load collaboration preferences:', error);
    }
  }
  
  private savePreferences(): void {
    try {
      const preferences = {
        showCollaborationPanel: this.showCollaborationPanel.get(),
        showUserCursors: this.showUserCursors.get(),
        showChatNotifications: this.showChatNotifications.get()
      };
      localStorage.setItem('exxede_collaboration_preferences', JSON.stringify(preferences));
    } catch (error) {
      logger.warn('Failed to save collaboration preferences:', error);
    }
  }
  
  // Public getters for computed state
  get state(): CollaborationState {
    return {
      isConnected: this.isConnected.get(),
      isConnecting: this.isConnecting.get(),
      connectionError: this.connectionError.get(),
      lastConnectionAttempt: this.lastConnectionAttempt.get(),
      currentSession: this.currentSession.get(),
      sessionId: this.sessionId.get(),
      connectedUsers: new Map([...this.connectedUsers]),
      currentUser: this.currentUser.get(),
      cursors: new Map([...this.cursors]),
      selections: new Map([...this.selections]),
      chatMessages: this.chatMessages.get(),
      unreadCount: this.unreadCount.get(),
      pendingChanges: this.pendingChanges.get(),
      lastSyncTimestamp: this.lastSyncTimestamp.get(),
      showCollaborationPanel: this.showCollaborationPanel.get(),
      showUserCursors: this.showUserCursors.get(),
      showChatNotifications: this.showChatNotifications.get()
    };
  }
}

// Export singleton instance
export const collaborationStore = new CollaborationStore();

// Hot module reload support
if (import.meta.hot) {
  import.meta.hot.data.collaborationStore = collaborationStore;
}
import { useState, useEffect, useCallback, useRef } from 'react';
import { WebSocketManager, defaultWebSocketConfig } from '~/lib/websocket/WebSocketManager';
import { CollaborationManager } from '~/lib/websocket/CollaborationManager';
import { useSupabaseAuth } from './useSupabaseAuth';
import { createScopedLogger } from '~/utils/logger';
import type {
  CollaborationSession,
  UserPresence,
  FileChange,
  OperationalTransform,
  CursorPosition,
  FileSelection,
  ChatMessage,
  User,
  ConflictDetection,
  ConflictResolution,
  SyncResponse,
  CollaborationConfig,
  SessionJoinResponse,
} from '~/lib/websocket/types';

const logger = createScopedLogger('useCollaboration');

export interface UseCollaborationOptions {
  projectId: string;
  sessionId?: string;
  config?: Partial<CollaborationConfig>;
  autoConnect?: boolean;
}

export interface UseCollaborationReturn {
  // Connection state
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  
  // Session management
  currentSession: CollaborationSession | null;
  currentUser: User | null;
  connectedUsers: UserPresence[];
  
  // Actions
  joinSession: (sessionId: string) => Promise<SessionJoinResponse>;
  leaveSession: () => Promise<void>;
  createSession: (name: string) => Promise<string>;
  
  // Collaboration features
  updateCursor: (filePath: string, line: number, column: number) => void;
  updateSelection: (filePath: string, startLine: number, startColumn: number, endLine: number, endColumn: number) => void;
  sendFileChange: (filePath: string, type: 'create' | 'update' | 'delete' | 'rename', content?: string, oldPath?: string) => void;
  sendOperation: (filePath: string, operations: any[], baseVersion: number) => void;
  sendChatMessage: (content: string, type?: 'message' | 'code' | 'file', metadata?: any) => void;
  requestSync: () => void;
  
  // Real-time data
  cursors: CursorPosition[];
  selections: FileSelection[];
  fileChanges: FileChange[];
  chatMessages: ChatMessage[];
  conflicts: ConflictDetection[];
  
  // Utilities
  getFileVersion: (filePath: string) => number;
  isUserOnline: (userId: string) => boolean;
  getUserPresence: (userId: string) => UserPresence | null;
}

const USER_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FECA57',
  '#FF9FF3', '#54A0FF', '#5F27CD', '#00D2D3', '#FF9F43',
  '#C44569', '#40407A', '#706FD3', '#F8B500', '#6C5CE7',
];

export function useCollaboration(options: UseCollaborationOptions): UseCollaborationReturn {
  const { projectId, sessionId, config = {}, autoConnect = true } = options;
  const { user: authUser } = useSupabaseAuth();
  
  // Connection state
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  
  // Session state
  const [currentSession, setCurrentSession] = useState<CollaborationSession | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [connectedUsers, setConnectedUsers] = useState<UserPresence[]>([]);
  
  // Real-time data
  const [cursors, setCursors] = useState<CursorPosition[]>([]);
  const [selections, setSelections] = useState<FileSelection[]>([]);
  const [fileChanges, setFileChanges] = useState<FileChange[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [conflicts, setConflicts] = useState<ConflictDetection[]>([]);
  
  // Managers
  const wsManagerRef = useRef<WebSocketManager | null>(null);
  const collaborationManagerRef = useRef<CollaborationManager | null>(null);
  
  // Initialize managers
  useEffect(() => {
    wsManagerRef.current = new WebSocketManager(defaultWebSocketConfig);
    collaborationManagerRef.current = new CollaborationManager(wsManagerRef.current, config);
    
    // Set up status handlers
    wsManagerRef.current.onStatusChange(setConnectionStatus);
    
    // Set up collaboration event handlers
    collaborationManagerRef.current.setEventHandlers({
      onUserJoin: (user) => {
        logger.info('User joined:', user.name);
      },
      onUserLeave: (userId) => {
        setConnectedUsers(prev => prev.filter(u => u.userId !== userId));
        setCursors(prev => prev.filter(c => c.userId !== userId));
        setSelections(prev => prev.filter(s => s.userId !== userId));
        logger.info('User left:', userId);
      },
      onPresenceUpdate: (presence) => {
        setConnectedUsers(prev => {
          const filtered = prev.filter(u => u.userId !== presence.userId);
          return [...filtered, presence];
        });
      },
      onCursorMove: (cursor) => {
        setCursors(prev => {
          const filtered = prev.filter(c => c.userId !== cursor.userId || c.filePath !== cursor.filePath);
          return [...filtered, cursor];
        });
      },
      onSelectionChange: (selection) => {
        setSelections(prev => {
          const filtered = prev.filter(s => s.userId !== selection.userId || s.filePath !== selection.filePath);
          return [...filtered, selection];
        });
      },
      onFileChange: (change) => {
        setFileChanges(prev => [...prev, change]);
      },
      onFileOperation: (operation) => {
        // Handle operational transforms
        logger.info('File operation received:', operation);
      },
      onChatMessage: (message) => {
        setChatMessages(prev => [...prev, message]);
      },
      onConflictDetected: (conflict) => {
        setConflicts(prev => [...prev, conflict]);
      },
      onConflictResolved: (resolution) => {
        setConflicts(prev => prev.filter(c => c.filePath !== resolution.filePath));
      },
      onSyncUpdate: (response) => {
        setFileChanges(prev => [...prev, ...response.changes]);
      },
    });
    
    return () => {
      collaborationManagerRef.current?.destroy();
      wsManagerRef.current?.destroy();
    };
  }, []);
  
  // Auto-connect when user is available
  useEffect(() => {
    if (autoConnect && authUser && !isConnected) {
      wsManagerRef.current?.connect();
    }
  }, [autoConnect, authUser, isConnected]);
  
  // Update connection status
  useEffect(() => {
    setIsConnected(connectionStatus === 'connected');
  }, [connectionStatus]);
  
  // Create current user from auth user
  useEffect(() => {
    if (authUser && !currentUser) {
      const userColor = USER_COLORS[Math.floor(Math.random() * USER_COLORS.length)];
      const user: User = {
        id: authUser.id,
        name: authUser.user_metadata?.full_name || authUser.email || 'Unknown User',
        email: authUser.email || '',
        avatar: authUser.user_metadata?.avatar_url,
        color: userColor,
      };
      setCurrentUser(user);
    }
  }, [authUser, currentUser]);
  
  // Session management
  const joinSession = useCallback(async (sessionId: string): Promise<SessionJoinResponse> => {
    if (!collaborationManagerRef.current || !currentUser) {
      throw new Error('Collaboration manager not initialized or user not available');
    }
    
    const response = await collaborationManagerRef.current.joinSession(sessionId, currentUser, projectId);
    
    if (response.success) {
      setCurrentSession(response.session);
      setConnectedUsers(response.currentUsers);
    }
    
    return response;
  }, [collaborationManagerRef, currentUser, projectId]);
  
  const leaveSession = useCallback(async (): Promise<void> => {
    if (!collaborationManagerRef.current) {
      return;
    }
    
    await collaborationManagerRef.current.leaveSession();
    setCurrentSession(null);
    setConnectedUsers([]);
    setCursors([]);
    setSelections([]);
    setFileChanges([]);
    setChatMessages([]);
    setConflicts([]);
  }, [collaborationManagerRef]);
  
  const createSession = useCallback(async (name: string): Promise<string> => {
    // This would typically make an API call to create a new session
    // For now, we'll generate a simple session ID
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Join the newly created session
    await joinSession(sessionId);
    
    return sessionId;
  }, [joinSession]);
  
  // Collaboration actions
  const updateCursor = useCallback((filePath: string, line: number, column: number) => {
    collaborationManagerRef.current?.updateCursor(filePath, line, column);
  }, []);
  
  const updateSelection = useCallback((filePath: string, startLine: number, startColumn: number, endLine: number, endColumn: number) => {
    collaborationManagerRef.current?.updateSelection(filePath, startLine, startColumn, endLine, endColumn);
  }, []);
  
  const sendFileChange = useCallback((filePath: string, type: 'create' | 'update' | 'delete' | 'rename', content?: string, oldPath?: string) => {
    collaborationManagerRef.current?.sendFileChange(filePath, type, content, oldPath);
  }, []);
  
  const sendOperation = useCallback((filePath: string, operations: any[], baseVersion: number) => {
    collaborationManagerRef.current?.sendOperation(filePath, operations, baseVersion);
  }, []);
  
  const sendChatMessage = useCallback((content: string, type: 'message' | 'code' | 'file' = 'message', metadata?: any) => {
    collaborationManagerRef.current?.sendChatMessage(content, type, metadata);
  }, []);
  
  const requestSync = useCallback(() => {
    collaborationManagerRef.current?.requestSync();
  }, []);
  
  // Utilities
  const getFileVersion = useCallback((filePath: string): number => {
    return collaborationManagerRef.current?.getFileVersion(filePath) || 0;
  }, []);
  
  const isUserOnline = useCallback((userId: string): boolean => {
    return connectedUsers.some(u => u.userId === userId && u.status === 'active');
  }, [connectedUsers]);
  
  const getUserPresence = useCallback((userId: string): UserPresence | null => {
    return connectedUsers.find(u => u.userId === userId) || null;
  }, [connectedUsers]);
  
  // Auto-join session if provided
  useEffect(() => {
    if (sessionId && currentUser && isConnected && !currentSession) {
      joinSession(sessionId).catch(error => {
        logger.error('Failed to auto-join session:', error);
      });
    }
  }, [sessionId, currentUser, isConnected, currentSession, joinSession]);
  
  return {
    // Connection state
    isConnected,
    connectionStatus,
    
    // Session management
    currentSession,
    currentUser,
    connectedUsers,
    
    // Actions
    joinSession,
    leaveSession,
    createSession,
    
    // Collaboration features
    updateCursor,
    updateSelection,
    sendFileChange,
    sendOperation,
    sendChatMessage,
    requestSync,
    
    // Real-time data
    cursors,
    selections,
    fileChanges,
    chatMessages,
    conflicts,
    
    // Utilities
    getFileVersion,
    isUserOnline,
    getUserPresence,
  };
}
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  MessageCircle,
  Wifi,
  WifiOff,
  Circle,
  User,
  Settings,
  Share2,
  Crown,
  Eye,
  EyeOff,
  Copy,
  Check,
  X,
} from 'lucide-react';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { useCollaboration } from '~/lib/hooks/useCollaboration';
import type { UserPresence, ChatMessage } from '~/lib/websocket/types';

interface CollaborationPanelProps {
  projectId: string;
  sessionId?: string;
  onSessionIdChange?: (sessionId: string) => void;
  isVisible?: boolean;
  onToggle?: () => void;
}

export function CollaborationPanel({
  projectId,
  sessionId,
  onSessionIdChange,
  isVisible = true,
  onToggle,
}: CollaborationPanelProps) {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'users' | 'chat' | 'settings'>('users');
  const [chatInput, setChatInput] = useState('');
  const [isSessionIdCopied, setIsSessionIdCopied] = useState(false);
  const [showSessionSettings, setShowSessionSettings] = useState(false);

  const {
    isConnected,
    connectionStatus,
    currentSession,
    currentUser,
    connectedUsers,
    joinSession,
    leaveSession,
    createSession,
    sendChatMessage,
    chatMessages,
    cursors,
    selections,
    isUserOnline,
    getUserPresence,
  } = useCollaboration({
    projectId,
    sessionId,
    autoConnect: true,
  });

  const handleCreateSession = async () => {
    try {
      const newSessionId = await createSession(
        `${currentUser?.name || 'User'}'s Session`
      );
      onSessionIdChange?.(newSessionId);
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  };

  const handleJoinSession = async (sessionId: string) => {
    try {
      await joinSession(sessionId);
      onSessionIdChange?.(sessionId);
    } catch (error) {
      console.error('Failed to join session:', error);
    }
  };

  const handleLeaveSession = async () => {
    try {
      await leaveSession();
      onSessionIdChange?.('');
    } catch (error) {
      console.error('Failed to leave session:', error);
    }
  };

  const handleSendMessage = () => {
    if (chatInput.trim()) {
      sendChatMessage(chatInput.trim());
      setChatInput('');
    }
  };

  const handleCopySessionId = async () => {
    if (currentSession?.id) {
      try {
        await navigator.clipboard.writeText(currentSession.id);
        setIsSessionIdCopied(true);
        setTimeout(() => setIsSessionIdCopied(false), 2000);
      } catch (error) {
        console.error('Failed to copy session ID:', error);
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'idle':
        return 'bg-yellow-500';
      case 'away':
        return 'bg-gray-500';
      default:
        return 'bg-gray-400';
    }
  };

  const getConnectionStatusColor = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'text-green-500';
      case 'connecting':
        return 'text-yellow-500';
      case 'error':
        return 'text-red-500';
      default:
        return 'text-gray-500';
    }
  };

  const getConnectionStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return language === 'es' ? 'Conectado' : 'Connected';
      case 'connecting':
        return language === 'es' ? 'Conectando...' : 'Connecting...';
      case 'error':
        return language === 'es' ? 'Error de conexión' : 'Connection error';
      default:
        return language === 'es' ? 'Desconectado' : 'Disconnected';
    }
  };

  if (!isVisible) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 300 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 300 }}
      className="fixed right-4 top-4 bottom-4 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden z-50"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Wifi className={`w-5 h-5 ${getConnectionStatusColor()}`} />
            ) : (
              <WifiOff className={`w-5 h-5 ${getConnectionStatusColor()}`} />
            )}
            <span className="font-semibold text-gray-900 dark:text-white">
              {language === 'es' ? 'Colaboración' : 'Collaboration'}
            </span>
          </div>
          <span className={`text-xs ${getConnectionStatusColor()}`}>
            {getConnectionStatusText()}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {onToggle && (
            <button
              onClick={onToggle}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
            >
              {isVisible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
          <button
            onClick={onToggle}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Session Status */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-blue-50 dark:bg-blue-900/20">
        {currentSession ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                {language === 'es' ? 'Sesión activa' : 'Active session'}
              </span>
              <button
                onClick={handleLeaveSession}
                className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
              >
                {language === 'es' ? 'Salir' : 'Leave'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-xs bg-white dark:bg-gray-800 px-2 py-1 rounded font-mono">
                {currentSession.id.substring(0, 8)}...
              </code>
              <button
                onClick={handleCopySessionId}
                className="p-1 hover:bg-blue-100 dark:hover:bg-blue-800 rounded transition-colors"
              >
                {isSessionIdCopied ? (
                  <Check size={12} className="text-green-600" />
                ) : (
                  <Copy size={12} className="text-blue-600" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {language === 'es' 
                ? 'No hay sesión activa' 
                : 'No active session'}
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleCreateSession}
                className="flex-1 px-3 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 transition-colors"
              >
                {language === 'es' ? 'Crear sesión' : 'Create session'}
              </button>
              <button
                onClick={() => setShowSessionSettings(true)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                {language === 'es' ? 'Unirse' : 'Join'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {[
          { id: 'users', icon: Users, label: language === 'es' ? 'Usuarios' : 'Users' },
          { id: 'chat', icon: MessageCircle, label: 'Chat' },
          { id: 'settings', icon: Settings, label: language === 'es' ? 'Configuración' : 'Settings' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as any)}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === id
                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Icon size={16} />
            {label}
            {id === 'users' && connectedUsers.length > 0 && (
              <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {connectedUsers.length}
              </span>
            )}
            {id === 'chat' && chatMessages.length > 0 && (
              <span className="bg-green-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {chatMessages.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'users' && (
          <div className="p-4 space-y-3 overflow-y-auto h-full">
            {connectedUsers.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <Users size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {language === 'es' 
                    ? 'No hay usuarios conectados' 
                    : 'No connected users'}
                </p>
              </div>
            ) : (
              connectedUsers.map((user) => (
                <div
                  key={user.userId}
                  className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="relative">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium"
                      style={{ backgroundColor: getUserPresence(user.userId)?.cursor?.filePath ? '#4F46E5' : '#6B7280' }}
                    >
                      {user.userId.charAt(0).toUpperCase()}
                    </div>
                    <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${getStatusColor(user.status)}`} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-white truncate">
                        {user.userId === currentUser?.id ? t('common.you') : user.userId}
                      </span>
                      {user.userId === currentSession?.users[0]?.id && (
                        <Crown size={14} className="text-yellow-500" />
                      )}
                    </div>
                    
                    {user.activeFile && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {language === 'es' ? 'Editando' : 'Editing'}: {user.activeFile}
                      </p>
                    )}
                    
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {user.status === 'active' && (language === 'es' ? 'Activo' : 'Active')}
                      {user.status === 'idle' && (language === 'es' ? 'Inactivo' : 'Idle')}
                      {user.status === 'away' && (language === 'es' ? 'Ausente' : 'Away')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.length === 0 ? (
                <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                  <MessageCircle size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">
                    {language === 'es' 
                      ? 'No hay mensajes' 
                      : 'No messages'}
                  </p>
                </div>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.userId === currentUser?.id ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[80%] p-3 rounded-lg ${
                      message.userId === currentUser?.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                    }`}>
                      <p className="text-xs opacity-75 mb-1">{message.userName}</p>
                      <p className="text-sm">{message.content}</p>
                      <p className="text-xs opacity-75 mt-1">
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={language === 'es' ? 'Escribe un mensaje...' : 'Type a message...'}
                  className="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  disabled={!currentSession}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!chatInput.trim() || !currentSession}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <MessageCircle size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-4 space-y-4 overflow-y-auto h-full">
            <div>
              <h3 className="font-medium text-gray-900 dark:text-white mb-2">
                {language === 'es' ? 'Configuración de sesión' : 'Session settings'}
              </h3>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {language === 'es' ? 'Compartir cursor' : 'Share cursor'}
                  </span>
                  <button className="w-12 h-6 bg-blue-600 rounded-full relative">
                    <div className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full transition-transform"></div>
                  </button>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {language === 'es' ? 'Mostrar selecciones' : 'Show selections'}
                  </span>
                  <button className="w-12 h-6 bg-blue-600 rounded-full relative">
                    <div className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full transition-transform"></div>
                  </button>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {language === 'es' ? 'Sincronización automática' : 'Auto sync'}
                  </span>
                  <button className="w-12 h-6 bg-blue-600 rounded-full relative">
                    <div className="absolute top-0.5 right-0.5 w-5 h-5 bg-white rounded-full transition-transform"></div>
                  </button>
                </div>
              </div>
            </div>
            
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setShowSessionSettings(true)}
                className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
              >
                <Share2 size={16} />
                {language === 'es' ? 'Invitar usuarios' : 'Invite users'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Session Settings Modal */}
      <AnimatePresence>
        {showSessionSettings && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/50 flex items-center justify-center p-4"
            onClick={() => setShowSessionSettings(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                {language === 'es' ? 'Unirse a sesión' : 'Join session'}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {language === 'es' ? 'ID de sesión' : 'Session ID'}
                  </label>
                  <input
                    type="text"
                    placeholder="session_123456..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowSessionSettings(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    {language === 'es' ? 'Cancelar' : 'Cancel'}
                  </button>
                  <button
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    {language === 'es' ? 'Unirse' : 'Join'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
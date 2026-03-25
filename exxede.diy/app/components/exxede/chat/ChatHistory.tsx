import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MessageCircle, Trash2, Calendar, ChevronDown, ChevronRight } from 'lucide-react';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface ChatSession {
  id: string;
  projectName: string;
  messages: any[];
  timestamp: Date;
  lastActivity: Date;
}

interface ChatHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  chatHistory: ChatSession[];
  currentSessionId: string;
  onLoadSession: (session: ChatSession) => void;
  onClearHistory: () => void;
}

export function ChatHistory({
  isOpen,
  onClose,
  chatHistory,
  currentSessionId,
  onLoadSession,
  onClearHistory,
}: ChatHistoryProps) {
  const { language } = useLanguage();
  const [expandedSessions, setExpandedSessions] = React.useState<Set<string>>(new Set());

  const toggleSessionExpansion = (sessionId: string) => {
    const newExpanded = new Set(expandedSessions);

    if (newExpanded.has(sessionId)) {
      newExpanded.delete(sessionId);
    } else {
      newExpanded.add(sessionId);
    }

    setExpandedSessions(newExpanded);
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) {
      return language === 'es' ? 'Hace menos de 1 hora' : 'Less than 1 hour ago';
    } else if (diffHours < 24) {
      return language === 'es'
        ? `Hace ${diffHours} hora${diffHours > 1 ? 's' : ''}`
        : `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return language === 'es'
        ? `Hace ${diffDays} día${diffDays > 1 ? 's' : ''}`
        : `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString(language === 'es' ? 'es-ES' : 'en-US');
    }
  };

  const getMessagePreview = (session: ChatSession) => {
    const lastUserMessage = session.messages.filter((msg) => msg.role === 'user').pop();

    if (lastUserMessage) {
      return lastUserMessage.content.slice(0, 50) + (lastUserMessage.content.length > 50 ? '...' : '');
    }

    return session.projectName.slice(0, 50) + (session.projectName.length > 50 ? '...' : '');
  };

  const sortedHistory = [...chatHistory].sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime());

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      {/* Sidebar */}
      <motion.div
        initial={{ x: -400 }}
        animate={{ x: 0 }}
        exit={{ x: -400 }}
        className="w-80 bg-white dark:bg-gray-800 h-full shadow-xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={20} className="text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {language === 'es' ? 'Historial de Conversaciones' : 'Chat History'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-500 dark:text-gray-400"
            >
              ×
            </button>
          </div>

          {sortedHistory.length > 0 && (
            <button
              onClick={onClearHistory}
              className="mt-2 flex items-center gap-2 px-3 py-1 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
            >
              <Trash2 size={14} />
              {language === 'es' ? 'Limpiar historial' : 'Clear history'}
            </button>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto">
          {sortedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 p-8">
              <MessageCircle size={48} className="mb-4 opacity-50" />
              <p className="text-center">
                {language === 'es' ? 'No hay conversaciones anteriores' : 'No previous conversations'}
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {sortedHistory.map((session) => (
                <div
                  key={session.id}
                  className={`border rounded-lg p-3 cursor-pointer transition-all ${
                    session.id === currentSessionId
                      ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <button
                          onClick={() => toggleSessionExpansion(session.id)}
                          className="flex-shrink-0 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                        >
                          {expandedSessions.has(session.id) ? (
                            <ChevronDown size={16} className="text-gray-500" />
                          ) : (
                            <ChevronRight size={16} className="text-gray-500" />
                          )}
                        </button>
                        <h3 className="font-medium text-gray-900 dark:text-white text-sm truncate">
                          {session.projectName}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <Calendar size={12} />
                        {formatDate(session.lastActivity)}
                      </div>

                      <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">
                        {session.messages.length} {language === 'es' ? 'mensajes' : 'messages'}
                      </p>
                    </div>

                    {session.id !== currentSessionId && (
                      <button
                        onClick={() => onLoadSession(session)}
                        className="flex-shrink-0 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                      >
                        {language === 'es' ? 'Cargar' : 'Load'}
                      </button>
                    )}
                  </div>

                  <AnimatePresence>
                    {expandedSessions.has(session.id) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700"
                      >
                        <div className="space-y-2">
                          {session.messages.slice(-3).map((message, index) => (
                            <div
                              key={index}
                              className={`text-xs p-2 rounded ${
                                message.role === 'user'
                                  ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300'
                                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                              }`}
                            >
                              <div className="font-medium mb-1">
                                {message.role === 'user' ? (language === 'es' ? 'Tú' : 'You') : 'Exxede'}
                              </div>
                              <div className="line-clamp-2">
                                {message.content.slice(0, 100)}
                                {message.content.length > 100 && '...'}
                              </div>
                            </div>
                          ))}

                          {session.messages.length > 3 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 text-center py-1">
                              +{session.messages.length - 3} {language === 'es' ? 'mensajes más' : 'more messages'}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Overlay */}
      <div className="flex-1" onClick={onClose} />
    </div>
  );
}

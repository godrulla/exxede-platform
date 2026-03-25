import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  Square,
  StepForward,
  ArrowDownCircle,
  ArrowUpCircle,
  Circle,
  X,
  Plus,
  Eye,
  EyeOff,
  AlertTriangle,
  Bug,
  Terminal,
  Settings,
  ChevronDown,
  ChevronRight,
  Trash2,
  Search,
} from 'lucide-react';
import { useDebugger } from '~/lib/hooks/useDebugger';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type { Breakpoint, DebugError } from '~/lib/debug/DebugManager';

interface DebugPanelProps {
  isVisible?: boolean;
  onToggle?: () => void;
  className?: string;
}

export function DebugPanel({ isVisible = true, onToggle, className = '' }: DebugPanelProps) {
  const { language, t } = useLanguage();
  const debugState = useDebugger();
  const [activeTab, setActiveTab] = useState<'breakpoints' | 'variables' | 'watch' | 'errors' | 'console'>('breakpoints');
  const [newWatchExpression, setNewWatchExpression] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const watchInputRef = useRef<HTMLInputElement>(null);

  if (!isVisible) {
    return null;
  }

  const handleAddWatchExpression = () => {
    if (newWatchExpression.trim()) {
      debugState.actions.addWatchExpression(newWatchExpression.trim());
      setNewWatchExpression('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddWatchExpression();
    }
  };

  const filteredBreakpoints = debugState.breakpoints.filter(bp =>
    searchTerm === '' || 
    bp.filePath.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bp.condition?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredErrors = debugState.errorLog.filter(error =>
    searchTerm === '' ||
    error.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
    error.filePath?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={`bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 ${className}`}
    >
      {/* Debug Panel Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <Bug size={16} className="text-blue-600 dark:text-blue-400" />
          <h3 className="font-medium text-gray-900 dark:text-white">
            {language === 'es' ? 'Panel de Depuración' : 'Debug Panel'}
          </h3>
          {debugState.isActive && (
            <div className={`w-2 h-2 rounded-full ${
              debugState.isPaused ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'
            }`} />
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Debug Controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={debugState.actions.resume}
              disabled={!debugState.isPaused}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-green-600"
              title={language === 'es' ? 'Continuar' : 'Resume'}
            >
              <Play size={14} />
            </button>
            
            <button
              onClick={debugState.actions.pause}
              disabled={!debugState.isActive || debugState.isPaused}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-yellow-600"
              title={language === 'es' ? 'Pausar' : 'Pause'}
            >
              <Pause size={14} />
            </button>

            <button
              onClick={debugState.actions.stepOver}
              disabled={!debugState.isPaused}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-blue-600"
              title={language === 'es' ? 'Saltar paso' : 'Step Over'}
            >
              <StepForward size={14} />
            </button>

            <button
              onClick={debugState.actions.stepInto}
              disabled={!debugState.isPaused}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-purple-600"
              title={language === 'es' ? 'Entrar en función' : 'Step Into'}
            >
              <ArrowDownCircle size={14} />
            </button>

            <button
              onClick={debugState.actions.stepOut}
              disabled={!debugState.isPaused}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-indigo-600"
              title={language === 'es' ? 'Salir de función' : 'Step Out'}
            >
              <ArrowUpCircle size={14} />
            </button>
          </div>

          {onToggle && (
            <button
              onClick={onToggle}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400"
              title={language === 'es' ? 'Cerrar panel' : 'Close panel'}
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Debug Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        {[
          { id: 'breakpoints', label: language === 'es' ? 'Puntos de interrupción' : 'Breakpoints', icon: Circle },
          { id: 'variables', label: language === 'es' ? 'Variables' : 'Variables', icon: Settings },
          { id: 'watch', label: language === 'es' ? 'Observar' : 'Watch', icon: Eye },
          { id: 'errors', label: language === 'es' ? 'Errores' : 'Errors', icon: AlertTriangle },
          { id: 'console', label: language === 'es' ? 'Consola' : 'Console', icon: Terminal },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white dark:bg-gray-900 text-blue-600 dark:text-blue-400 border-b-2 border-blue-600'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <tab.icon size={14} />
            {tab.label}
            {tab.id === 'errors' && debugState.errorLog.length > 0 && (
              <span className="bg-red-500 text-white text-xs px-1 rounded-full min-w-[16px] h-4 flex items-center justify-center">
                {debugState.errorLog.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      {(activeTab === 'breakpoints' || activeTab === 'errors') && (
        <div className="p-2 border-b border-gray-200 dark:border-gray-700">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={language === 'es' ? 'Buscar...' : 'Search...'}
              className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      )}

      {/* Tab Content */}
      <div className="h-64 overflow-y-auto">
        {activeTab === 'breakpoints' && (
          <div className="p-3 space-y-2">
            {filteredBreakpoints.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <Circle size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {language === 'es' 
                    ? 'No hay puntos de interrupción activos' 
                    : 'No active breakpoints'}
                </p>
              </div>
            ) : (
              filteredBreakpoints.map((breakpoint) => (
                <motion.div
                  key={breakpoint.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded"
                >
                  <button
                    onClick={() => debugState.actions.toggleBreakpoint(breakpoint.id)}
                    className={`w-4 h-4 rounded-full border-2 ${
                      breakpoint.enabled
                        ? 'bg-red-500 border-red-500'
                        : 'border-gray-400 bg-transparent'
                    }`}
                  />
                  
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {breakpoint.filePath.split('/').pop()}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {language === 'es' ? 'Línea' : 'Line'} {breakpoint.line}
                      {breakpoint.condition && ` • ${breakpoint.condition}`}
                    </div>
                  </div>

                  <div className="text-xs text-gray-400">
                    {breakpoint.hitCount}
                  </div>

                  <button
                    onClick={() => debugState.actions.removeBreakpoint(breakpoint.id)}
                    className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-red-500"
                  >
                    <X size={12} />
                  </button>
                </motion.div>
              ))
            )}
          </div>
        )}

        {activeTab === 'variables' && (
          <div className="p-3">
            <div className="text-center text-gray-500 dark:text-gray-400 py-8">
              <Settings size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">
                {language === 'es' 
                  ? 'Variables disponibles cuando la ejecución esté pausada' 
                  : 'Variables available when execution is paused'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'watch' && (
          <div className="p-3 space-y-3">
            {/* Add Watch Expression */}
            <div className="flex gap-2">
              <input
                ref={watchInputRef}
                type="text"
                value={newWatchExpression}
                onChange={(e) => setNewWatchExpression(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={language === 'es' ? 'Agregar expresión...' : 'Add expression...'}
                className="flex-1 px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleAddWatchExpression}
                className="px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
              >
                <Plus size={14} />
              </button>
            </div>

            {/* Watch Expressions */}
            {debugState.watchExpressions.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <Eye size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {language === 'es' 
                    ? 'No hay expresiones de observación' 
                    : 'No watch expressions'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {debugState.watchExpressions.map((expression, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {expression}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {debugState.watchResults.get(expression) || 'Not evaluated'}
                      </div>
                    </div>
                    <button
                      onClick={() => debugState.actions.removeWatchExpression(expression)}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-red-500"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'errors' && (
          <div className="p-3 space-y-2">
            {filteredErrors.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <AlertTriangle size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {language === 'es' ? 'No hay errores registrados' : 'No errors logged'}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {filteredErrors.length} {language === 'es' ? 'errores' : 'errors'}
                  </span>
                  <button
                    onClick={debugState.actions.clearErrors}
                    className="text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                  >
                    <Trash2 size={12} className="inline mr-1" />
                    {language === 'es' ? 'Limpiar' : 'Clear'}
                  </button>
                </div>
                
                {filteredErrors.map((error) => (
                  <motion.div
                    key={error.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`p-2 rounded border-l-4 ${
                      error.severity === 'error' 
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/10' 
                        : error.severity === 'warning'
                        ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/10'
                        : 'border-blue-500 bg-blue-50 dark:bg-blue-900/10'
                    }`}
                  >
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {error.message}
                    </div>
                    {error.filePath && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {error.filePath}:{error.line}:{error.column}
                      </div>
                    )}
                    <div className="text-xs text-gray-400 mt-1">
                      {error.timestamp.toLocaleTimeString()}
                    </div>
                  </motion.div>
                ))}
              </>
            )}
          </div>
        )}

        {activeTab === 'console' && (
          <div className="p-3">
            <div className="text-center text-gray-500 dark:text-gray-400 py-8">
              <Terminal size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm">
                {language === 'es' 
                  ? 'La salida de la consola aparece en el terminal' 
                  : 'Console output appears in the terminal'}
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
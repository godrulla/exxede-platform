import { atom } from 'nanostores';

// Logs Store for Exxede.diy
export interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'debug' | 'info' | 'warn' | 'error';
  category: 'system' | 'ai' | 'container' | 'user' | 'network' | 'security';
  message: string;
  data?: any;
  source?: string;
  userId?: string;
  sessionId?: string;
}

export interface LogsState {
  entries: LogEntry[];
  maxEntries: number;
  filters: {
    level: LogEntry['level'][];
    category: LogEntry['category'][];
    search: string;
  };
  isEnabled: boolean;
  showTimestamps: boolean;
  showSources: boolean;
}

// Default logs state
const defaultLogsState: LogsState = {
  entries: [],
  maxEntries: 1000, // Keep last 1000 entries
  filters: {
    level: ['debug', 'info', 'warn', 'error'],
    category: ['system', 'ai', 'container', 'user', 'network', 'security'],
    search: '',
  },
  isEnabled: true,
  showTimestamps: true,
  showSources: true,
};

// Store atom
export const logStore = atom<LogsState>(defaultLogsState);

// Generate unique ID for log entries
function generateLogId(): string {
  return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Extend logStore with additional methods for compatibility
Object.assign(logStore, {
  logs: logStore, // Reference to itself for .logs access
  
  logSystem: (message: string, data?: any) => {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: new Date(),
      level: 'info',
      category: 'system',
      message,
      data,
      source: 'system',
    };
    
    const state = logStore.get();
    const newEntries = [...state.entries, entry];
    
    // Keep only the last maxEntries
    const entries = newEntries.slice(-state.maxEntries);
    
    logStore.set({
      ...state,
      entries,
    });
  },
  
  logError: (message: string, data?: any) => {
    const entry: LogEntry = {
      id: generateLogId(),
      timestamp: new Date(),
      level: 'error',
      category: 'system',
      message,
      data,
      source: 'system',
    };
    
    const state = logStore.get();
    const newEntries = [...state.entries, entry];
    
    // Keep only the last maxEntries
    const entries = newEntries.slice(-state.maxEntries);
    
    logStore.set({
      ...state,
      entries,
    });
  },
  
  isRead: (id: string): boolean => {
    // Stub implementation - in a real app, this would track read status
    return false;
  },
});

// Add a log entry
export function addLog(
  level: LogEntry['level'],
  category: LogEntry['category'],
  message: string,
  data?: any,
  source?: string,
): void {
  const state = logStore.get();

  if (!state.isEnabled) {
    return;
  }

  const entry: LogEntry = {
    id: generateLogId(),
    timestamp: new Date(),
    level,
    category,
    message,
    data,
    source,
    sessionId: getSessionId(),
  };

  const newEntries = [...state.entries, entry];

  // Keep only the last maxEntries
  if (newEntries.length > state.maxEntries) {
    newEntries.splice(0, newEntries.length - state.maxEntries);
  }

  logStore.set({
    ...state,
    entries: newEntries,
  });

  // Also log to console in development
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    const consoleMethod = level === 'debug' ? 'debug' : level === 'warn' ? 'warn' : level === 'error' ? 'error' : 'log';
    console[consoleMethod](`[${category.toUpperCase()}] ${message}`, data || '');
  }
}

// Convenience functions for different log levels
export function logDebug(category: LogEntry['category'], message: string, data?: any, source?: string): void {
  addLog('debug', category, message, data, source);
}

export function logInfo(category: LogEntry['category'], message: string, data?: any, source?: string): void {
  addLog('info', category, message, data, source);
}

export function logWarn(category: LogEntry['category'], message: string, data?: any, source?: string): void {
  addLog('warn', category, message, data, source);
}

export function logError(category: LogEntry['category'], message: string, data?: any, source?: string): void {
  addLog('error', category, message, data, source);
}

// System logs
export function logSystem(message: string, data?: any): void {
  logInfo('system', message, data, 'exxede-system');
}

export function logSystemError(message: string, error?: any): void {
  logError('system', message, error, 'exxede-system');
}

// AI logs
export function logAI(message: string, data?: any): void {
  logInfo('ai', message, data, 'exxede-ai');
}

export function logAIError(message: string, error?: any): void {
  logError('ai', message, error, 'exxede-ai');
}

// Container logs
export function logContainer(message: string, data?: any): void {
  logInfo('container', message, data, 'exxede-container');
}

export function logContainerError(message: string, error?: any): void {
  logError('container', message, error, 'exxede-container');
}

// User activity logs
export function logUser(message: string, data?: any): void {
  logInfo('user', message, data, 'exxede-user');
}

// Network logs
export function logNetwork(message: string, data?: any): void {
  logDebug('network', message, data, 'exxede-network');
}

export function logNetworkError(message: string, error?: any): void {
  logError('network', message, error, 'exxede-network');
}

// Security logs
export function logSecurity(message: string, data?: any): void {
  logWarn('security', message, data, 'exxede-security');
}

// Clear logs
export function clearLogs(): void {
  const state = logStore.get();
  logStore.set({
    ...state,
    entries: [],
  });
}

// Set log filters
export function setLogFilters(filters: Partial<LogsState['filters']>): void {
  const state = logStore.get();
  logStore.set({
    ...state,
    filters: {
      ...state.filters,
      ...filters,
    },
  });
}

// Toggle logging
export function toggleLogging(): void {
  const state = logStore.get();
  logStore.set({
    ...state,
    isEnabled: !state.isEnabled,
  });
}

// Set max entries
export function setMaxEntries(maxEntries: number): void {
  const state = logStore.get();
  const newEntries = [...state.entries];

  if (newEntries.length > maxEntries) {
    newEntries.splice(0, newEntries.length - maxEntries);
  }

  logStore.set({
    ...state,
    maxEntries,
    entries: newEntries,
  });
}

// Get filtered logs
export function getFilteredLogs(): LogEntry[] {
  const state = logStore.get();
  const { entries, filters } = state;

  return entries.filter((entry) => {
    // Filter by level
    if (!filters.level.includes(entry.level)) {
      return false;
    }

    // Filter by category
    if (!filters.category.includes(entry.category)) {
      return false;
    }

    // Filter by search term
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      const messageMatch = entry.message.toLowerCase().includes(searchTerm);
      const sourceMatch = entry.source?.toLowerCase().includes(searchTerm);
      const dataMatch = entry.data && JSON.stringify(entry.data).toLowerCase().includes(searchTerm);

      if (!messageMatch && !sourceMatch && !dataMatch) {
        return false;
      }
    }

    return true;
  });
}

// Export logs to JSON
export function exportLogs(): string {
  const logs = getFilteredLogs();
  return JSON.stringify(logs, null, 2);
}

// Get session ID (simple implementation)
function getSessionId(): string {
  if (typeof window !== 'undefined') {
    let sessionId = sessionStorage.getItem('exxede_session_id');

    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('exxede_session_id', sessionId);
    }

    return sessionId;
  }

  return 'server_session';
}

// Initialize logging
export function initializeLogs(): void {
  logSystem('Exxede.diy logging system initialized');

  // Log any unhandled errors
  if (typeof window !== 'undefined') {
    window.addEventListener('error', (event) => {
      logSystemError('Unhandled error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error?.stack,
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      logSystemError('Unhandled promise rejection', {
        reason: event.reason,
      });
    });
  }
}

// Log performance metrics
export function logPerformance(operation: string, duration: number, data?: any): void {
  logDebug('system', `Performance: ${operation} took ${duration}ms`, data);
}

// Create a timer for performance logging
export function createPerformanceTimer(operation: string) {
  const start = performance.now();
  return {
    end: (data?: any) => {
      const duration = performance.now() - start;
      logPerformance(operation, duration, data);

      return duration;
    },
  };
}

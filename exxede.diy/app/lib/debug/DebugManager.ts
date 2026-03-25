import { createScopedLogger } from '~/utils/logger';
import { exxedeWorkbenchStore } from '~/lib/stores/exxede-workbench';

const logger = createScopedLogger('DebugManager');

export interface Breakpoint {
  id: string;
  filePath: string;
  line: number;
  column?: number;
  condition?: string;
  enabled: boolean;
  hitCount: number;
  timestamp: Date;
}

export interface DebugVariable {
  name: string;
  value: any;
  type: string;
  scope: 'local' | 'global' | 'closure';
  path: string[];
}

export interface DebugStack {
  id: string;
  functionName: string;
  filePath: string;
  line: number;
  column: number;
  scope: DebugVariable[];
}

export interface DebugSession {
  id: string;
  status: 'stopped' | 'running' | 'paused' | 'error';
  breakpoints: Breakpoint[];
  currentStack: DebugStack[];
  watchExpressions: string[];
  errorLog: DebugError[];
  startTime: Date;
  language: 'javascript' | 'typescript' | 'python' | 'rust' | 'other';
}

export interface DebugError {
  id: string;
  message: string;
  stack: string;
  filePath?: string;
  line?: number;
  column?: number;
  timestamp: Date;
  severity: 'error' | 'warning' | 'info';
}

export interface DebugConfiguration {
  autoBreakOnExceptions: boolean;
  autoBreakOnUnhandledRejections: boolean;
  enableSourceMaps: boolean;
  enableHotReload: boolean;
  consoleLevel: 'error' | 'warn' | 'info' | 'debug' | 'verbose';
  maxStackDepth: number;
  maxVariableDepth: number;
}

class DebugManager {
  private sessions = new Map<string, DebugSession>();
  private activeSession: string | null = null;
  private configuration: DebugConfiguration = {
    autoBreakOnExceptions: true,
    autoBreakOnUnhandledRejections: true,
    enableSourceMaps: true,
    enableHotReload: true,
    consoleLevel: 'info',
    maxStackDepth: 20,
    maxVariableDepth: 3,
  };

  private eventListeners = new Map<string, Set<Function>>();

  constructor() {
    this.setupGlobalErrorHandling();
    this.setupConsoleInterception();
  }

  // Session Management
  createSession(id: string, language: DebugSession['language'] = 'javascript'): DebugSession {
    const session: DebugSession = {
      id,
      status: 'stopped',
      breakpoints: [],
      currentStack: [],
      watchExpressions: [],
      errorLog: [],
      startTime: new Date(),
      language,
    };

    this.sessions.set(id, session);
    logger.info(`Debug session created: ${id}`);
    this.emit('session:created', session);
    
    return session;
  }

  getSession(id: string): DebugSession | undefined {
    return this.sessions.get(id);
  }

  setActiveSession(id: string): boolean {
    if (this.sessions.has(id)) {
      this.activeSession = id;
      this.emit('session:activated', this.sessions.get(id));
      return true;
    }
    return false;
  }

  getActiveSession(): DebugSession | undefined {
    return this.activeSession ? this.sessions.get(this.activeSession) : undefined;
  }

  // Breakpoint Management
  addBreakpoint(filePath: string, line: number, condition?: string): Breakpoint {
    const session = this.getActiveSession();
    if (!session) {
      throw new Error('No active debug session');
    }

    const breakpoint: Breakpoint = {
      id: crypto.randomUUID(),
      filePath,
      line,
      condition,
      enabled: true,
      hitCount: 0,
      timestamp: new Date(),
    };

    session.breakpoints.push(breakpoint);
    logger.info(`Breakpoint added: ${filePath}:${line}`);
    this.emit('breakpoint:added', breakpoint);

    return breakpoint;
  }

  removeBreakpoint(id: string): boolean {
    const session = this.getActiveSession();
    if (!session) return false;

    const index = session.breakpoints.findIndex(bp => bp.id === id);
    if (index !== -1) {
      const removed = session.breakpoints.splice(index, 1)[0];
      this.emit('breakpoint:removed', removed);
      return true;
    }
    return false;
  }

  toggleBreakpoint(id: string): boolean {
    const session = this.getActiveSession();
    if (!session) return false;

    const breakpoint = session.breakpoints.find(bp => bp.id === id);
    if (breakpoint) {
      breakpoint.enabled = !breakpoint.enabled;
      this.emit('breakpoint:toggled', breakpoint);
      return true;
    }
    return false;
  }

  // Variable Inspection
  async inspectVariable(variablePath: string[]): Promise<DebugVariable | null> {
    const session = this.getActiveSession();
    if (!session || session.status !== 'paused') {
      return null;
    }

    try {
      // In a real implementation, this would interface with the actual runtime
      // For now, we'll simulate variable inspection
      const mockVariable: DebugVariable = {
        name: variablePath[variablePath.length - 1],
        value: `Mock value for ${variablePath.join('.')}`,
        type: 'string',
        scope: 'local',
        path: variablePath,
      };

      return mockVariable;
    } catch (error) {
      logger.error('Failed to inspect variable:', error);
      return null;
    }
  }

  // Watch Expressions
  addWatchExpression(expression: string): void {
    const session = this.getActiveSession();
    if (!session) return;

    if (!session.watchExpressions.includes(expression)) {
      session.watchExpressions.push(expression);
      this.emit('watch:added', expression);
    }
  }

  removeWatchExpression(expression: string): boolean {
    const session = this.getActiveSession();
    if (!session) return false;

    const index = session.watchExpressions.indexOf(expression);
    if (index !== -1) {
      session.watchExpressions.splice(index, 1);
      this.emit('watch:removed', expression);
      return true;
    }
    return false;
  }

  async evaluateWatchExpressions(): Promise<Map<string, any>> {
    const session = this.getActiveSession();
    if (!session) return new Map();

    const results = new Map<string, any>();

    for (const expression of session.watchExpressions) {
      try {
        // In a real implementation, this would evaluate the expression in the current context
        results.set(expression, `Evaluated: ${expression}`);
      } catch (error) {
        results.set(expression, `Error: ${error}`);
      }
    }

    return results;
  }

  // Error Tracking
  logError(error: Omit<DebugError, 'id' | 'timestamp'>): void {
    const session = this.getActiveSession();
    if (!session) return;

    const debugError: DebugError = {
      ...error,
      id: crypto.randomUUID(),
      timestamp: new Date(),
    };

    session.errorLog.push(debugError);
    
    // Keep only last 100 errors
    if (session.errorLog.length > 100) {
      session.errorLog.shift();
    }

    this.emit('error:logged', debugError);

    // Auto-break on exceptions if configured
    if (this.configuration.autoBreakOnExceptions && error.severity === 'error') {
      this.pauseExecution('exception', debugError.filePath, debugError.line);
    }
  }

  // Execution Control
  pauseExecution(reason: 'breakpoint' | 'step' | 'exception', filePath?: string, line?: number): void {
    const session = this.getActiveSession();
    if (!session) return;

    session.status = 'paused';
    this.emit('execution:paused', { reason, filePath, line });

    // Update terminal output
    exxedeWorkbenchStore.addTerminalOutput(
      `⏸️ Execution paused: ${reason}${filePath ? ` at ${filePath}:${line}` : ''}`
    );
  }

  resumeExecution(): void {
    const session = this.getActiveSession();
    if (!session) return;

    session.status = 'running';
    this.emit('execution:resumed');

    exxedeWorkbenchStore.addTerminalOutput('▶️ Execution resumed');
  }

  stepOver(): void {
    const session = this.getActiveSession();
    if (!session || session.status !== 'paused') return;

    // Simulate step over operation
    this.emit('execution:step', 'over');
    exxedeWorkbenchStore.addTerminalOutput('👣 Step over');
  }

  stepInto(): void {
    const session = this.getActiveSession();
    if (!session || session.status !== 'paused') return;

    this.emit('execution:step', 'into');
    exxedeWorkbenchStore.addTerminalOutput('👣 Step into');
  }

  stepOut(): void {
    const session = this.getActiveSession();
    if (!session || session.status !== 'paused') return;

    this.emit('execution:step', 'out');
    exxedeWorkbenchStore.addTerminalOutput('👣 Step out');
  }

  // Console Integration
  private setupConsoleInterception(): void {
    const originalMethods = {
      log: console.log,
      warn: console.warn,
      error: console.error,
      info: console.info,
      debug: console.debug,
    };

    ['log', 'warn', 'error', 'info', 'debug'].forEach(method => {
      const original = originalMethods[method as keyof typeof originalMethods];
      
      (console as any)[method] = (...args: any[]) => {
        // Call original method
        original.apply(console, args);

        // Log to debug session
        const session = this.getActiveSession();
        if (session) {
          const message = args.map(arg => 
            typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
          ).join(' ');

          if (method === 'error') {
            this.logError({
              message,
              stack: new Error().stack || '',
              severity: 'error',
            });
          }

          // Add to terminal output
          exxedeWorkbenchStore.addTerminalOutput(
            `🖥️ [${method.toUpperCase()}] ${message}`
          );
        }
      };
    });
  }

  // Global Error Handling
  private setupGlobalErrorHandling(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.logError({
          message: event.message,
          stack: event.error?.stack || '',
          filePath: event.filename,
          line: event.lineno,
          column: event.colno,
          severity: 'error',
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        this.logError({
          message: `Unhandled Promise Rejection: ${event.reason}`,
          stack: event.reason?.stack || '',
          severity: 'error',
        });

        if (this.configuration.autoBreakOnUnhandledRejections) {
          this.pauseExecution('exception');
        }
      });
    }
  }

  // Configuration
  updateConfiguration(updates: Partial<DebugConfiguration>): void {
    this.configuration = { ...this.configuration, ...updates };
    this.emit('configuration:updated', this.configuration);
  }

  getConfiguration(): DebugConfiguration {
    return { ...this.configuration };
  }

  // Event System
  on(event: string, listener: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(listener);
  }

  off(event: string, listener: Function): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.delete(listener);
    }
  }

  private emit(event: string, data?: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          logger.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  // Cleanup
  destroy(): void {
    this.sessions.clear();
    this.activeSession = null;
    this.eventListeners.clear();
    logger.info('DebugManager destroyed');
  }
}

// Export singleton instance
export const debugManager = new DebugManager();

// Hot module reload support
if (import.meta.hot) {
  import.meta.hot.data.debugManager = debugManager;
}
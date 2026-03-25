import { useState, useEffect, useCallback, useRef } from 'react';
import { debugManager, type DebugSession, type Breakpoint, type DebugError, type DebugVariable } from '~/lib/debug/DebugManager';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('useDebugger');

export interface DebuggerState {
  currentSession: DebugSession | null;
  isActive: boolean;
  isPaused: boolean;
  breakpoints: Breakpoint[];
  watchExpressions: string[];
  watchResults: Map<string, any>;
  errorLog: DebugError[];
  callStack: any[];
}

export interface DebuggerActions {
  createSession: (language?: DebugSession['language']) => string;
  activateSession: (sessionId: string) => void;
  addBreakpoint: (filePath: string, line: number, condition?: string) => Breakpoint;
  removeBreakpoint: (id: string) => void;
  toggleBreakpoint: (id: string) => void;
  addWatchExpression: (expression: string) => void;
  removeWatchExpression: (expression: string) => void;
  inspectVariable: (path: string[]) => Promise<DebugVariable | null>;
  pause: () => void;
  resume: () => void;
  stepOver: () => void;
  stepInto: () => void;
  stepOut: () => void;
  clearErrors: () => void;
}

export function useDebugger(autoCreateSession = true) {
  const [state, setState] = useState<DebuggerState>({
    currentSession: null,
    isActive: false,
    isPaused: false,
    breakpoints: [],
    watchExpressions: [],
    watchResults: new Map(),
    errorLog: [],
    callStack: [],
  });

  const sessionIdRef = useRef<string | null>(null);

  // Update state from current session
  const updateStateFromSession = useCallback(() => {
    const session = debugManager.getActiveSession();
    setState(prevState => ({
      ...prevState,
      currentSession: session || null,
      isActive: !!session,
      isPaused: session?.status === 'paused',
      breakpoints: session?.breakpoints || [],
      watchExpressions: session?.watchExpressions || [],
      errorLog: session?.errorLog || [],
    }));
  }, []);

  // Initialize debug session
  useEffect(() => {
    if (autoCreateSession && !sessionIdRef.current) {
      const sessionId = `session-${Date.now()}`;
      debugManager.createSession(sessionId, 'javascript');
      debugManager.setActiveSession(sessionId);
      sessionIdRef.current = sessionId;
      updateStateFromSession();
    }
  }, [autoCreateSession, updateStateFromSession]);

  // Set up event listeners
  useEffect(() => {
    const handleSessionCreated = () => updateStateFromSession();
    const handleSessionActivated = () => updateStateFromSession();
    const handleBreakpointAdded = () => updateStateFromSession();
    const handleBreakpointRemoved = () => updateStateFromSession();
    const handleBreakpointToggled = () => updateStateFromSession();
    const handleWatchAdded = () => updateStateFromSession();
    const handleWatchRemoved = () => updateStateFromSession();
    const handleErrorLogged = () => updateStateFromSession();
    const handleExecutionPaused = () => updateStateFromSession();
    const handleExecutionResumed = () => updateStateFromSession();
    
    const handleWatchEvaluation = async () => {
      const results = await debugManager.evaluateWatchExpressions();
      setState(prev => ({ ...prev, watchResults: results }));
    };

    debugManager.on('session:created', handleSessionCreated);
    debugManager.on('session:activated', handleSessionActivated);
    debugManager.on('breakpoint:added', handleBreakpointAdded);
    debugManager.on('breakpoint:removed', handleBreakpointRemoved);
    debugManager.on('breakpoint:toggled', handleBreakpointToggled);
    debugManager.on('watch:added', handleWatchAdded);
    debugManager.on('watch:removed', handleWatchRemoved);
    debugManager.on('error:logged', handleErrorLogged);
    debugManager.on('execution:paused', handleExecutionPaused);
    debugManager.on('execution:resumed', handleExecutionResumed);
    debugManager.on('execution:step', handleWatchEvaluation);

    return () => {
      debugManager.off('session:created', handleSessionCreated);
      debugManager.off('session:activated', handleSessionActivated);
      debugManager.off('breakpoint:added', handleBreakpointAdded);
      debugManager.off('breakpoint:removed', handleBreakpointRemoved);
      debugManager.off('breakpoint:toggled', handleBreakpointToggled);
      debugManager.off('watch:added', handleWatchAdded);
      debugManager.off('watch:removed', handleWatchRemoved);
      debugManager.off('error:logged', handleErrorLogged);
      debugManager.off('execution:paused', handleExecutionPaused);
      debugManager.off('execution:resumed', handleExecutionResumed);
      debugManager.off('execution:step', handleWatchEvaluation);
    };
  }, [updateStateFromSession]);

  // Evaluate watch expressions when they change
  useEffect(() => {
    if (state.watchExpressions.length > 0) {
      debugManager.evaluateWatchExpressions().then(results => {
        setState(prev => ({ ...prev, watchResults: results }));
      });
    }
  }, [state.watchExpressions]);

  const actions: DebuggerActions = {
    createSession: useCallback((language = 'javascript') => {
      const sessionId = `session-${Date.now()}`;
      debugManager.createSession(sessionId, language);
      sessionIdRef.current = sessionId;
      return sessionId;
    }, []),

    activateSession: useCallback((sessionId: string) => {
      debugManager.setActiveSession(sessionId);
      sessionIdRef.current = sessionId;
    }, []),

    addBreakpoint: useCallback((filePath: string, line: number, condition?: string) => {
      return debugManager.addBreakpoint(filePath, line, condition);
    }, []),

    removeBreakpoint: useCallback((id: string) => {
      debugManager.removeBreakpoint(id);
    }, []),

    toggleBreakpoint: useCallback((id: string) => {
      debugManager.toggleBreakpoint(id);
    }, []),

    addWatchExpression: useCallback((expression: string) => {
      debugManager.addWatchExpression(expression);
    }, []),

    removeWatchExpression: useCallback((expression: string) => {
      debugManager.removeWatchExpression(expression);
    }, []),

    inspectVariable: useCallback(async (path: string[]) => {
      return await debugManager.inspectVariable(path);
    }, []),

    pause: useCallback(() => {
      debugManager.pauseExecution('step');
    }, []),

    resume: useCallback(() => {
      debugManager.resumeExecution();
    }, []),

    stepOver: useCallback(() => {
      debugManager.stepOver();
    }, []),

    stepInto: useCallback(() => {
      debugManager.stepInto();
    }, []),

    stepOut: useCallback(() => {
      debugManager.stepOut();
    }, []),

    clearErrors: useCallback(() => {
      const session = debugManager.getActiveSession();
      if (session) {
        session.errorLog = [];
        updateStateFromSession();
      }
    }, [updateStateFromSession]),
  };

  return {
    ...state,
    actions,
    debugManager, // Expose manager for advanced use cases
  };
}
import { useState, useEffect, useCallback } from 'react';
import { testManager, type TestSuite, type TestCase, type TestRun, type TestConfiguration, type TestCoverage } from '~/lib/testing/TestManager';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('useTesting');

export interface TestingState {
  discoveredTests: TestSuite[];
  currentRun: TestRun | null;
  testHistory: TestRun[];
  coverage: TestCoverage | null;
  isRunning: boolean;
  isDiscovering: boolean;
  watchMode: boolean;
  configuration: TestConfiguration;
}

export interface TestingActions {
  discoverTests: (pattern?: string[]) => Promise<TestSuite[]>;
  runAllTests: () => Promise<TestRun>;
  runTestSuite: (suiteId: string) => Promise<TestRun>;
  runSingleTest: (testId: string) => Promise<TestCase | null>;
  debugTest: (testId: string) => Promise<void>;
  generateCoverage: () => Promise<TestCoverage>;
  enableWatchMode: () => void;
  disableWatchMode: () => void;
  updateConfiguration: (updates: Partial<TestConfiguration>) => void;
  clearHistory: () => void;
}

export function useTesting(autoDiscover = true) {
  const [state, setState] = useState<TestingState>({
    discoveredTests: [],
    currentRun: null,
    testHistory: [],
    coverage: null,
    isRunning: false,
    isDiscovering: false,
    watchMode: false,
    configuration: testManager.getConfiguration(),
  });

  // Update state from test manager
  const updateStateFromManager = useCallback(() => {
    setState(prevState => ({
      ...prevState,
      currentRun: testManager.getCurrentRun(),
      testHistory: testManager.getAllTestRuns(),
      configuration: testManager.getConfiguration(),
      watchMode: testManager.getConfiguration().watchMode,
    }));
  }, []);

  // Set up event listeners
  useEffect(() => {
    const handleTestsDiscovered = (suites: TestSuite[]) => {
      setState(prev => ({ ...prev, discoveredTests: suites, isDiscovering: false }));
    };

    const handleRunStarted = (run: TestRun) => {
      setState(prev => ({ ...prev, currentRun: run, isRunning: true }));
    };

    const handleRunCompleted = (run: TestRun) => {
      setState(prev => ({ 
        ...prev, 
        currentRun: run, 
        isRunning: false,
        testHistory: [run, ...prev.testHistory].slice(0, 20) // Keep last 20 runs
      }));
    };

    const handleRunFailed = ({ testRun }: { testRun: TestRun }) => {
      setState(prev => ({ 
        ...prev, 
        currentRun: testRun, 
        isRunning: false,
        testHistory: [testRun, ...prev.testHistory].slice(0, 20)
      }));
    };

    const handleTestStarted = () => {
      updateStateFromManager();
    };

    const handleTestPassed = () => {
      updateStateFromManager();
    };

    const handleTestFailed = () => {
      updateStateFromManager();
    };

    const handleSuiteStarted = () => {
      updateStateFromManager();
    };

    const handleSuiteCompleted = () => {
      updateStateFromManager();
    };

    const handleCoverageGenerated = (coverage: TestCoverage) => {
      setState(prev => ({ ...prev, coverage }));
    };

    const handleConfigurationUpdated = (config: TestConfiguration) => {
      setState(prev => ({ ...prev, configuration: config, watchMode: config.watchMode }));
    };

    const handleWatchEnabled = () => {
      setState(prev => ({ ...prev, watchMode: true }));
    };

    const handleWatchDisabled = () => {
      setState(prev => ({ ...prev, watchMode: false }));
    };

    // Register event listeners
    testManager.on('tests:discovered', handleTestsDiscovered);
    testManager.on('run:started', handleRunStarted);
    testManager.on('run:completed', handleRunCompleted);
    testManager.on('run:failed', handleRunFailed);
    testManager.on('test:started', handleTestStarted);
    testManager.on('test:passed', handleTestPassed);
    testManager.on('test:failed', handleTestFailed);
    testManager.on('suite:started', handleSuiteStarted);
    testManager.on('suite:completed', handleSuiteCompleted);
    testManager.on('coverage:generated', handleCoverageGenerated);
    testManager.on('configuration:updated', handleConfigurationUpdated);
    testManager.on('watch:enabled', handleWatchEnabled);
    testManager.on('watch:disabled', handleWatchDisabled);

    return () => {
      testManager.off('tests:discovered', handleTestsDiscovered);
      testManager.off('run:started', handleRunStarted);
      testManager.off('run:completed', handleRunCompleted);
      testManager.off('run:failed', handleRunFailed);
      testManager.off('test:started', handleTestStarted);
      testManager.off('test:passed', handleTestPassed);
      testManager.off('test:failed', handleTestFailed);
      testManager.off('suite:started', handleSuiteStarted);
      testManager.off('suite:completed', handleSuiteCompleted);
      testManager.off('coverage:generated', handleCoverageGenerated);
      testManager.off('configuration:updated', handleConfigurationUpdated);
      testManager.off('watch:enabled', handleWatchEnabled);
      testManager.off('watch:disabled', handleWatchDisabled);
    };
  }, [updateStateFromManager]);

  // Auto-discover tests on mount
  useEffect(() => {
    if (autoDiscover && state.discoveredTests.length === 0 && !state.isDiscovering) {
      setState(prev => ({ ...prev, isDiscovering: true }));
      testManager.discoverTests().catch(error => {
        logger.error('Failed to auto-discover tests:', error);
        setState(prev => ({ ...prev, isDiscovering: false }));
      });
    }
  }, [autoDiscover, state.discoveredTests.length, state.isDiscovering]);

  const actions: TestingActions = {
    discoverTests: useCallback(async (pattern?: string[]) => {
      setState(prev => ({ ...prev, isDiscovering: true }));
      try {
        const suites = await testManager.discoverTests(pattern);
        return suites;
      } finally {
        setState(prev => ({ ...prev, isDiscovering: false }));
      }
    }, []),

    runAllTests: useCallback(async () => {
      return await testManager.runTests();
    }, []),

    runTestSuite: useCallback(async (suiteId: string) => {
      return await testManager.runTests([suiteId]);
    }, []),

    runSingleTest: useCallback(async (testId: string) => {
      return await testManager.runSingleTestCase(testId);
    }, []),

    debugTest: useCallback(async (testId: string) => {
      await testManager.debugTest(testId);
    }, []),

    generateCoverage: useCallback(async () => {
      const coverage = await testManager.generateCoverageReport();
      return coverage;
    }, []),

    enableWatchMode: useCallback(() => {
      testManager.enableWatchMode();
    }, []),

    disableWatchMode: useCallback(() => {
      testManager.disableWatchMode();
    }, []),

    updateConfiguration: useCallback((updates: Partial<TestConfiguration>) => {
      testManager.updateConfiguration(updates);
    }, []),

    clearHistory: useCallback(() => {
      setState(prev => ({ ...prev, testHistory: [] }));
    }, []),
  };

  // Computed values
  const stats = {
    totalTests: state.discoveredTests.reduce((sum, suite) => sum + suite.tests.length, 0),
    totalSuites: state.discoveredTests.length,
    lastRunStats: state.currentRun ? {
      passed: state.currentRun.passedTests,
      failed: state.currentRun.failedTests,
      skipped: state.currentRun.skippedTests,
      total: state.currentRun.totalTests,
      duration: state.currentRun.duration,
      passRate: state.currentRun.totalTests > 0 ? (state.currentRun.passedTests / state.currentRun.totalTests) * 100 : 0,
    } : null,
    coverageStats: state.coverage ? {
      statements: state.coverage.statements,
      branches: state.coverage.branches,
      functions: state.coverage.functions,
      lines: state.coverage.lines,
      overall: (state.coverage.statements + state.coverage.branches + state.coverage.functions + state.coverage.lines) / 4,
    } : null,
  };

  return {
    ...state,
    actions,
    stats,
    testManager, // Expose manager for advanced use cases
  };
}
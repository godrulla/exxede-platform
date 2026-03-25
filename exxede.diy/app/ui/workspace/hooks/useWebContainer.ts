import { useState, useEffect } from 'react';
import { webContainerManager } from '~/lib/web-container/manager';

// Add type declaration for our custom window property
declare global {
  interface Window {
    __SES_ERROR_HANDLER_SETUP?: boolean;
  }
}

// Early SES error suppression for WebContainer
function setupEarlySESErrorSuppression() {
  if (typeof window !== 'undefined' && !window.__SES_ERROR_HANDLER_SETUP) {
    // Mark that we've set up the handler to avoid duplicates
    window.__SES_ERROR_HANDLER_SETUP = true;

    // Store original console methods
    const originalError = console.error;
    const originalWarn = console.warn;
    const originalLog = console.log;

    // Intercept console methods to filter SES exceptions
    console.error = function (...args) {
      const firstArg = args[0];

      if (typeof firstArg === 'string' && firstArg.includes('SES_UNCAUGHT_EXCEPTION')) {
        return; // Silently ignore all SES exceptions
      }

      originalError.apply(console, args);
    };

    console.warn = function (...args) {
      const firstArg = args[0];

      if (typeof firstArg === 'string' && firstArg.includes('SES_UNCAUGHT_EXCEPTION')) {
        return; // Silently ignore all SES warnings
      }

      originalWarn.apply(console, args);
    };

    console.log = function (...args) {
      const firstArg = args[0];

      if (typeof firstArg === 'string' && firstArg.includes('SES_UNCAUGHT_EXCEPTION')) {
        return; // Silently ignore all SES logs
      }

      originalLog.apply(console, args);
    };
  }
}

export function useWebContainer() {
  const [containerReady, setContainerReady] = useState<boolean>(false);
  const [containerStatus, setContainerStatus] = useState<string>('Initializing');
  const [bootProgress, setBootProgress] = useState<number>(0);
  const [retryCount, setRetryCount] = useState<number>(0);

  useEffect(() => {
    const init = async () => {
      if (typeof window === 'undefined') {
        setContainerStatus('WebContainer is not available on the server');
        return;
      }

      // Set up early SES error suppression before WebContainer operations
      setupEarlySESErrorSuppression();

      setContainerStatus('Checking environment...');
      setBootProgress(20);

      // Check browser compatibility
      if (typeof SharedArrayBuffer === 'undefined') {
        setContainerStatus('SharedArrayBuffer not available - Cross-Origin isolation required');
        setContainerReady(false);

        return;
      }

      setContainerStatus('Booting WebContainer...');
      setBootProgress(40);

      try {
        // Re-enabled with stable WebContainer version and SES fixes
        await webContainerManager.getContainer();

        setBootProgress(80);
        setContainerStatus('Validating container...');

        // Perform health check
        const health = await webContainerManager.healthCheck();

        if (!health.healthy) {
          throw new Error(health.error || 'Container health check failed');
        }

        setBootProgress(100);
        setContainerStatus('WebContainer is ready');
        setContainerReady(true);
        console.log('WebContainer successfully initialized');
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error('WebContainer initialization failed:', errorMessage);
        setContainerStatus(`Failed to boot WebContainer: ${errorMessage}`);
        setContainerReady(false);
        setBootProgress(0);

        // Retry logic for transient failures
        if (retryCount < 2) {
          setTimeout(() => {
            setRetryCount((prev) => prev + 1);
            setContainerStatus(`Retrying initialization (${retryCount + 1}/3)...`);
            init();
          }, 3000);
        }
      }
    };

    init();
  }, []);

  return { containerReady, containerStatus, bootProgress, retryCount };
}

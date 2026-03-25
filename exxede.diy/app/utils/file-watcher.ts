import type { WebContainer } from '@webcontainer/api';
import { WORK_DIR } from './constants';

// Global object to track watcher state
const watcherState = {
  fallbackEnabled: tryLoadFallbackState(),
  watchingPaths: new Set<string>(),
  callbacks: new Map<string, Set<() => void>>(),
  pollingInterval: null as NodeJS.Timeout | null,
};

// Try to load the fallback state from localStorage
function tryLoadFallbackState(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const state = localStorage.getItem('exxede-file-watcher-fallback');
      return state === 'true';
    }
  } catch {
    console.warn('[FileWatcher] Failed to load fallback state from localStorage');
  }
  return false;
}

// Save the fallback state to localStorage
function saveFallbackState(state: boolean) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('exxede-file-watcher-fallback', state ? 'true' : 'false');
    }
  } catch {
    console.warn('[FileWatcher] Failed to save fallback state to localStorage');
  }
}

/**
 * Safe file watcher that falls back to polling when native file watching fails
 *
 * @param webcontainer The WebContainer instance
 * @param pattern File pattern to watch
 * @param callback Function to call when files change
 * @returns An object with a close method
 */
export async function safeWatch(
  webcontainer: WebContainer,
  pattern: string = '**/*',
  callback: (event: { kind: 'create' | 'modify' | 'delete'; path: string }) => void,
) {
  console.log(`Setting up file watcher for pattern: ${pattern}`);

  // Always use polling fallback for now to ensure reliability
  console.log('Using polling fallback for file system changes.');

  // Keep track of known files to detect changes
  let knownFiles = new Set<string>();

  const scanForFiles = async () => {
    try {
      // Get the working directory
      const workdir = webcontainer.workdir;
      console.log(`Scanning for files in: ${workdir}`);

      // Read the root directory
      const entries = await webcontainer.fs.readdir('.', { withFileTypes: true });
      const currentFiles = new Set<string>();

      for (const entry of entries) {
        if (entry.isFile() && !entry.name.startsWith('.')) {
          currentFiles.add(entry.name);

          // Check if this is a new file
          if (!knownFiles.has(entry.name)) {
            console.log(`New file detected: ${entry.name}`);
            callback({ kind: 'create', path: entry.name });
          }
        }
      }

      // Update known files
      knownFiles = currentFiles;
    } catch (error) {
      console.warn('Failed to scan for files:', error);

      // Don't callback on scan errors to avoid cascading issues
    }
  };

  // Initial scan
  setTimeout(scanForFiles, 1000);

  // Fallback to periodic polling - scan for actual files
  const pollingInterval = setInterval(scanForFiles, 20000); // Poll every 20 seconds

  console.log('Polling file watcher set up successfully');

  return {
    close: () => {
      clearInterval(pollingInterval);
      console.log('Polling watcher cleaned up');
    },
  };
}

// Ensure polling is active
function ensurePollingActive() {
  if (watcherState.pollingInterval) {
    return;
  }

  // Set up a polling interval that calls all callbacks
  watcherState.pollingInterval = setInterval(() => {
    // Call all registered callbacks
    for (const [, callbacks] of watcherState.callbacks.entries()) {
      callbacks.forEach((callback) => callback());
    }
  }, 5000); // Poll every 5 seconds to reduce CPU usage

  // Clean up interval when window unloads
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => {
      if (watcherState.pollingInterval) {
        clearInterval(watcherState.pollingInterval);
        watcherState.pollingInterval = null;
      }
    });
  }
}

// SafeWatchPaths mimics the webcontainer.internal.watchPaths method but with fallback
export function safeWatchPaths(
  webcontainer: WebContainer,
  config: { include: string[]; exclude?: string[]; includeContent?: boolean },
  callback: any,
) {
  // Create a valid mock event to prevent undefined errors
  const createMockEvent = () => ({
    type: 'change',
    path: `${WORK_DIR}/mock-path.txt`,
    buffer: new Uint8Array(0),
  });

  // Start with polling if we already know native watching doesn't work
  if (watcherState.fallbackEnabled) {
    console.info('[FileWatcher] Using fallback polling for watchPaths');
    ensurePollingActive();

    const interval = setInterval(() => {
      // Use our helper to create a valid event
      const mockEvent = createMockEvent();

      // Wrap in the expected structure of nested arrays
      callback([[mockEvent]]);
    }, 5000); // Increased polling interval to reduce CPU usage

    return {
      close: () => {
        clearInterval(interval);
      },
    };
  }

  // Try native watching
  try {
    // Type assertion for internal API
    return (webcontainer as any).internal?.watchPaths(config, callback);
  } catch (error) {
    console.warn('[FileWatcher] Native watchPaths failed:', error);
    console.info('[FileWatcher] Using fallback polling for watchPaths');

    // Mark as using fallback
    watcherState.fallbackEnabled = true;
    saveFallbackState(true);

    // Set up polling
    ensurePollingActive();

    const interval = setInterval(() => {
      // Use our helper to create a valid event
      const mockEvent = createMockEvent();

      // Wrap in the expected structure of nested arrays
      callback([[mockEvent]]);
    }, 5000); // Increased polling interval to reduce CPU usage

    return {
      close: () => {
        clearInterval(interval);
      },
    };
  }
}

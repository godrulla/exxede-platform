import { useState, useEffect, useRef } from 'react';
import { TERMINAL_CONFIG } from '~/utils/constants';
import { webContainerManager } from '~/lib/web-container/manager';

interface TerminalOptions {
  containerReady?: boolean;
  onCommand?: (command: string) => void;
}

export function useTerminal(options: TerminalOptions = {}) {
  const { containerReady = false, onCommand } = options;
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<any | null>(null);
  const fitAddonRef = useRef<any | null>(null);
  const searchAddonRef = useRef<any | null>(null);
  const [terminalReady, setTerminalReady] = useState(false);
  const [currentProcess, setCurrentProcess] = useState<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || xtermRef.current) {
      return;
    }

    const initTerminal = async () => {
      // Check multiple times for terminal ref
      let attempts = 0;
      const maxAttempts = 10;

      while (!terminalRef.current && attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 50));
        attempts++;
      }

      if (!terminalRef.current) {
        console.warn('Terminal ref not available after waiting');
        return;
      }

      try {
        const [{ Terminal }, { FitAddon }, { SearchAddon }, { WebLinksAddon }] = await Promise.all([
          import('@xterm/xterm'),
          import('@xterm/addon-fit'),
          import('@xterm/addon-search'),
          import('@xterm/addon-web-links'),
        ]);

        const term = new Terminal({
          ...TERMINAL_CONFIG,
          rows: 24,
          cols: 80,
        });

        // Load addons for enhanced functionality
        const fitAddon = new FitAddon();
        const searchAddon = new SearchAddon();
        const webLinksAddon = new WebLinksAddon();

        term.loadAddon(fitAddon);
        term.loadAddon(searchAddon);
        term.loadAddon(webLinksAddon);

        // Double-check the ref is still available
        if (!terminalRef.current) {
          console.warn('Terminal ref disappeared during initialization');
          return;
        }

        term.open(terminalRef.current);
        fitAddon.fit();

        xtermRef.current = term;
        fitAddonRef.current = fitAddon;
        searchAddonRef.current = searchAddon;

        // Add keyboard shortcuts for terminal navigation
        term.attachCustomKeyEventHandler((e) => {
          // Ctrl+Shift+F for search
          if (e.ctrlKey && e.shiftKey && e.code === 'KeyF') {
            e.preventDefault();

            // TODO: Implement search UI
            return false;
          }

          // Ctrl+Shift+C for copy (let browser handle it)
          if (e.ctrlKey && e.shiftKey && e.code === 'KeyC') {
            return true;
          }

          // Ctrl+Shift+V for paste (let browser handle it)
          if (e.ctrlKey && e.shiftKey && e.code === 'KeyV') {
            return true;
          }

          // Page Up/Down for scrolling
          if (e.code === 'PageUp') {
            term.scrollLines(-10);
            return false;
          }

          if (e.code === 'PageDown') {
            term.scrollLines(10);
            return false;
          }

          // Ctrl+Home/End for scroll to top/bottom
          if (e.ctrlKey && e.code === 'Home') {
            term.scrollToTop();
            return false;
          }

          if (e.ctrlKey && e.code === 'End') {
            term.scrollToBottom();
            return false;
          }

          return true;
        });

        term.writeln('\x1b[32mExxede Terminal Ready\x1b[0m');
        term.writeln('\x1b[90mKeyboard shortcuts: Page Up/Down (scroll), Ctrl+Home/End (top/bottom)\x1b[0m');

        setTerminalReady(true);
        console.log('Terminal initialized successfully');
      } catch (error) {
        console.error('Failed to initialize terminal:', error);
      }
    };

    // Delay initialization to ensure DOM is ready
    const timeoutId = setTimeout(initTerminal, 100);

    const resizeObserver = new ResizeObserver(() => {
      if (fitAddonRef.current) {
        try {
          fitAddonRef.current.fit();
        } catch (error) {
          console.warn('Failed to fit terminal:', error);
        }
      }
    });

    if (terminalRef.current) {
      resizeObserver.observe(terminalRef.current);
    }

    return () => {
      clearTimeout(timeoutId);
      resizeObserver.disconnect();

      if (currentProcess) {
        try {
          currentProcess.kill();
        } catch (error) {
          console.warn('Failed to kill process:', error);
        }
      }

      if (xtermRef.current) {
        xtermRef.current.dispose();
        xtermRef.current = null;
      }

      if (fitAddonRef.current) {
        fitAddonRef.current = null;
      }

      if (searchAddonRef.current) {
        searchAddonRef.current = null;
      }
    };
  }, []);

  // Connect terminal to WebContainer when both are ready
  useEffect(() => {
    const connectToWebContainer = async () => {
      if (!terminalReady || !containerReady || !xtermRef.current || currentProcess) {
        return;
      }

      try {
        const term = xtermRef.current;

        // Clear previous messages and show simple terminal header
        term.clear();
        term.writeln('\x1b[32mExxede Terminal\x1b[0m');

        // First ensure WebContainer is properly booted
        const container = await webContainerManager.getContainer();

        if (!container) {
          throw new Error('WebContainer not available');
        }

        // Spawn a shell process in the WebContainer using bash instead of jsh
        const shellProcess = await container.spawn('bash', [], {
          terminal: {
            cols: term.cols,
            rows: term.rows,
          },
        });

        setCurrentProcess(shellProcess);

        // Set up terminal input handling
        const handleInput = (data: string) => {
          shellProcess.input.getWriter().write(data);
        };

        term.onData(handleInput);

        // Handle shell output with better error handling
        shellProcess.output
          .pipeTo(
            new WritableStream({
              write(data) {
                try {
                  if (term && typeof data === 'string') {
                    term.write(data);
                  } else if (data instanceof Uint8Array) {
                    const decoder = new TextDecoder();
                    term.write(decoder.decode(data));
                  }
                } catch (error) {
                  console.error('Error writing to terminal:', error);
                }
              },
              close() {
                console.log('Terminal shell output stream closed');
              },
              abort(reason) {
                console.error('Terminal shell output stream aborted:', reason);
              },
            }),
          )
          .catch((error) => {
            console.error('Error in terminal output pipe:', error);
          });

        // Handle process exit
        shellProcess.exit.then((exitCode) => {
          term.writeln(`\r\n\x1b[33mProcess exited with code: ${exitCode}\x1b[0m`);
          setCurrentProcess(null);
        });

        // Terminal is ready - no technical details for users
        console.log('Terminal connected to WebContainer bash shell');
      } catch (error) {
        console.error('Failed to connect terminal to WebContainer:', error);

        if (xtermRef.current) {
          xtermRef.current.writeln(
            `\r\n\x1b[31mError: ${error instanceof Error ? error.message : 'Unknown error'}\x1b[0m`,
          );
        }
      }
    };

    connectToWebContainer();
  }, [terminalReady, containerReady, currentProcess]);

  const executeCommand = async (command: string) => {
    if (!xtermRef.current || !currentProcess) {
      console.warn('Terminal or process not ready for command execution');
      return false;
    }

    try {
      const term = xtermRef.current;

      // Show the command being executed
      term.writeln(`\x1b[92m$ ${command}\x1b[0m`);

      // Write command to terminal input stream
      const writer = currentProcess.input.getWriter();
      await writer.write(command + '\r\n');
      writer.releaseLock();

      if (onCommand) {
        onCommand(command);
      }

      return true;
    } catch (error) {
      console.error('Failed to execute command:', error);

      if (xtermRef.current) {
        xtermRef.current.writeln(
          `\x1b[31mError executing command: ${error instanceof Error ? error.message : 'Unknown error'}\x1b[0m`,
        );
      }

      return false;
    }
  };

  return {
    terminalRef,
    xtermRef,
    terminalReady,
    executeCommand,
    isConnected: !!currentProcess,
  };
}

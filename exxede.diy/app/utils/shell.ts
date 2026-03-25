import type { WebContainer, WebContainerProcess } from '@webcontainer/api';
import type { ITerminal } from '~/types/terminal';
import { withResolvers } from './promises';
import { atom } from 'nanostores';
import { expoUrlAtom } from '~/lib/stores/qrCodeStore';
import { createScopedLogger } from './logger';

const logger = createScopedLogger('Shell');

export async function newShellProcess(webcontainer: WebContainer, terminal: ITerminal) {
  logger.debug('Creating new shell process...');

  try {
    // Try JSH first, then fallback to basic shells if needed
    let process: WebContainerProcess;
    let shellType = 'jsh';

    try {
      // Try JSH shell first
      process = await webcontainer.spawn('/bin/jsh', ['--osc'], {
        terminal: {
          cols: terminal.cols ?? 80,
          rows: terminal.rows ?? 15,
        },
      });
      logger.debug('✓ JSH process spawned successfully');
    } catch (jshError) {
      logger.warn('JSH shell failed, trying bash fallback:', jshError);

      try {
        // Fallback to bash
        process = await webcontainer.spawn('/bin/bash', ['-i'], {
          terminal: {
            cols: terminal.cols ?? 80,
            rows: terminal.rows ?? 15,
          },
        });
        shellType = 'bash';
        logger.debug('✓ Bash process spawned successfully');
      } catch (bashError) {
        logger.warn('Bash shell failed, trying sh fallback:', bashError);

        // Final fallback to sh
        process = await webcontainer.spawn('/bin/sh', [], {
          terminal: {
            cols: terminal.cols ?? 80,
            rows: terminal.rows ?? 15,
          },
        });
        shellType = 'sh';
        logger.debug('✓ Shell process spawned successfully');
      }
    }

    const input = process.input?.getWriter();
    const output = process.output;

    if (shellType === 'jsh') {
      // JSH shell with OSC support
      const jshReady = withResolvers<void>();
      const timeout = setTimeout(() => {
        logger.error('✗ Shell initialization timeout');
        jshReady.reject(new Error('Shell initialization timeout after 10 seconds'));
      }, 10000);

      let isInteractive = false;
      output
        .pipeTo(
          new WritableStream({
            write(data) {
              if (!isInteractive) {
                const [, osc] = data.match(/\x1b\]654;([^\x07]+)\x07/) || [];

                if (osc === 'interactive') {
                  isInteractive = true;
                  clearTimeout(timeout);
                  logger.debug('✓ Shell became interactive');
                  jshReady.resolve();
                }
              }

              terminal.write(data);
            },
          }),
        )
        .catch((error) => {
          logger.error('✗ Shell output stream error:', error);
          clearTimeout(timeout);
          jshReady.reject(error);
        });

      terminal.onData((data) => {
        if (isInteractive && input) {
          try {
            input.write(data);
          } catch (error) {
            logger.error('✗ Failed to write to shell input:', error);
          }
        }
      });

      await jshReady.promise;
    } else {
      // Basic shell (bash/sh) - no OSC support
      logger.debug(`Using ${shellType} shell without OSC support`);

      output
        .pipeTo(
          new WritableStream({
            write(data) {
              terminal.write(data);
            },
          }),
        )
        .catch((error) => {
          logger.error('✗ Shell output stream error:', error);
        });

      terminal.onData((data) => {
        if (input) {
          try {
            input.write(data);
          } catch (error) {
            logger.error('✗ Failed to write to shell input:', error);
          }
        }
      });

      // For bash, set up a basic prompt
      if (shellType === 'bash') {
        try {
          input.write('export PS1="\\u@\\h:\\w\\$ "\n');
        } catch (error) {
          logger.warn('Failed to set bash prompt:', error);
        }
      }
    }

    logger.debug('✓ Shell process ready');

    return process;
  } catch (error) {
    logger.error('✗ Failed to create shell process:', error);
    throw error;
  }
}

export type ExecutionResult = { output: string; exitCode: number } | undefined;

export class ExxedeShell {
  #initialized: (() => void) | undefined;
  #readyPromise: Promise<void>;
  #webcontainer: WebContainer | undefined;
  #terminal: ITerminal | undefined;
  #process: WebContainerProcess | undefined;
  executionState = atom<
    { sessionId: string; active: boolean; executionPrms?: Promise<any>; abort?: () => void } | undefined
  >();
  #outputStream: ReadableStreamDefaultReader<string> | undefined;
  #shellInputStream: WritableStreamDefaultWriter<string> | undefined;

  constructor() {
    this.#readyPromise = new Promise((resolve) => {
      this.#initialized = resolve;
    });
  }

  ready() {
    return this.#readyPromise;
  }

  async init(webcontainer: WebContainer, terminal: ITerminal) {
    logger.debug('Initializing ExxedeShell...');
    this.#webcontainer = webcontainer;
    this.#terminal = terminal;

    try {
      // Use all three streams from tee: one for terminal, one for command execution, one for Expo URL detection
      const { process, commandStream, expoUrlStream } = await this.newExxedeShellProcess(webcontainer, terminal);
      this.#process = process;
      this.#outputStream = commandStream.getReader();

      logger.debug('✓ Shell process created and streams configured');

      // Start background Expo URL watcher immediately
      this._watchExpoUrlInBackground(expoUrlStream);

      await this.waitTillOscCode('interactive');
      logger.debug('✓ ExxedeShell initialization complete');
      this.#initialized?.();
    } catch (error) {
      logger.error('✗ ExxedeShell initialization failed:', error);
      throw error;
    }
  }

  async newExxedeShellProcess(webcontainer: WebContainer, terminal: ITerminal) {
    const args: string[] = [];
    const process = await webcontainer.spawn('/bin/jsh', ['--osc', ...args], {
      terminal: {
        cols: terminal.cols ?? 80,
        rows: terminal.rows ?? 15,
      },
    });

    const input = process.input?.getWriter();
    this.#shellInputStream = input;

    // Tee the output so we can have three independent readers
    const [streamA, streamB] = process.output.tee();
    const [streamC, streamD] = streamB.tee();

    const jshReady = withResolvers<void>();
    let isInteractive = false;
    streamA.pipeTo(
      new WritableStream({
        write(data) {
          if (!isInteractive) {
            const [, osc] = data.match(/\x1b\]654;([^\x07]+)\x07/) || [];

            if (osc === 'interactive') {
              isInteractive = true;
              jshReady.resolve();
            }
          }

          terminal.write(data);
        },
      }),
    );

    terminal.onData((data) => {
      if (isInteractive && input) {
        input.write(data);
      }
    });

    await jshReady.promise;

    // Return all streams for use in init
    return { process, terminalStream: streamA, commandStream: streamC, expoUrlStream: streamD };
  }

  // Dedicated background watcher for Expo URL
  private async _watchExpoUrlInBackground(stream: ReadableStream<string>) {
    const reader = stream.getReader();
    let buffer = '';
    const expoUrlRegex = /(exp:\/\/[^\s]+)/;

    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        break;
      }

      buffer += value || '';

      const expoUrlMatch = buffer.match(expoUrlRegex);

      if (expoUrlMatch) {
        const cleanUrl = expoUrlMatch[1]
          .replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '')
          .replace(/[^\x20-\x7E]+$/g, '');
        expoUrlAtom.set(cleanUrl);
        buffer = buffer.slice(buffer.indexOf(expoUrlMatch[1]) + expoUrlMatch[1].length);
      }

      if (buffer.length > 2048) {
        buffer = buffer.slice(-2048);
      }
    }
  }

  get terminal() {
    return this.#terminal;
  }

  get process() {
    return this.#process;
  }

  async executeCommand(sessionId: string, command: string, abort?: () => void): Promise<ExecutionResult> {
    logger.debug(`Executing command: ${command}`);

    if (!this.process || !this.terminal) {
      logger.error('✗ No process or terminal available for command execution');
      return undefined;
    }

    const state = this.executionState.get();

    if (state?.active && state.abort) {
      logger.debug('Aborting previous command execution');
      state.abort();
    }

    try {
      /*
       * interrupt the current execution
       *  this.#shellInputStream?.write('\x03');
       */
      this.terminal.input?.('\x03');
      await this.waitTillOscCode('prompt');

      if (state && state.executionPrms) {
        await state.executionPrms;
      }

      logger.debug(`Sending command to terminal: ${command.trim()}`);

      //start a new execution
      this.terminal.input?.(command.trim() + '\n');

      //wait for the execution to finish
      const executionPromise = this.getCurrentExecutionResult();
      this.executionState.set({ sessionId, active: true, executionPrms: executionPromise, abort });

      // Add timeout for command execution
      const timeoutPromise = new Promise<ExecutionResult>((_, reject) => {
        setTimeout(() => {
          logger.error(`✗ Command execution timeout: ${command}`);
          reject(new Error(`Command execution timeout after 30 seconds: ${command}`));
        }, 30000);
      });

      const resp = await Promise.race([executionPromise, timeoutPromise]);
      this.executionState.set({ sessionId, active: false });

      if (resp) {
        try {
          resp.output = cleanTerminalOutput(resp.output);
          logger.debug(`✓ Command completed with exit code ${resp.exitCode}: ${command}`);
        } catch (error) {
          logger.warn('Failed to format terminal output:', error);
        }
      }

      return resp;
    } catch (error) {
      this.executionState.set({ sessionId, active: false });
      logger.error(`✗ Command execution failed: ${command}`, error);
      throw error;
    }
  }

  async getCurrentExecutionResult(): Promise<ExecutionResult> {
    const { output, exitCode } = await this.waitTillOscCode('exit');
    return { output, exitCode };
  }

  onQRCodeDetected?: (qrCode: string) => void;

  async waitTillOscCode(waitCode: string) {
    let fullOutput = '';
    let exitCode: number = 0;
    let buffer = ''; // <-- Add a buffer to accumulate output

    if (!this.#outputStream) {
      return { output: fullOutput, exitCode };
    }

    const tappedStream = this.#outputStream;

    // Regex for Expo URL
    const expoUrlRegex = /(exp:\/\/[^\s]+)/;

    while (true) {
      const { value, done } = await tappedStream.read();

      if (done) {
        break;
      }

      const text = value || '';
      fullOutput += text;
      buffer += text; // <-- Accumulate in buffer

      // Extract Expo URL from buffer and set store
      const expoUrlMatch = buffer.match(expoUrlRegex);

      if (expoUrlMatch) {
        // Remove any trailing ANSI escape codes or non-printable characters
        const cleanUrl = expoUrlMatch[1]
          .replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '')
          .replace(/[^\x20-\x7E]+$/g, '');
        expoUrlAtom.set(cleanUrl);

        // Remove everything up to and including the URL from the buffer to avoid duplicate matches
        buffer = buffer.slice(buffer.indexOf(expoUrlMatch[1]) + expoUrlMatch[1].length);
      }

      // Check if command completion signal with exit code
      const [, osc, , , code] = text.match(/\x1b\]654;([^\x07=]+)=?((-?\d+):(\d+))?\x07/) || [];

      if (osc === 'exit') {
        exitCode = parseInt(code, 10);
      }

      if (osc === waitCode) {
        break;
      }
    }

    return { output: fullOutput, exitCode };
  }
}

/**
 * Cleans and formats terminal output while preserving structure and paths
 * Handles ANSI, OSC, and various terminal control sequences
 */
export function cleanTerminalOutput(input: string): string {
  // Step 1: Remove OSC sequences (including those with parameters)
  const removeOsc = input
    .replace(/\x1b\](\d+;[^\x07\x1b]*|\d+[^\x07\x1b]*)\x07/g, '')
    .replace(/\](\d+;[^\n]*|\d+[^\n]*)/g, '');

  // Step 2: Remove ANSI escape sequences and color codes more thoroughly
  const removeAnsi = removeOsc
    // Remove all escape sequences with parameters
    .replace(/\u001b\[[\?]?[0-9;]*[a-zA-Z]/g, '')
    .replace(/\x1b\[[\?]?[0-9;]*[a-zA-Z]/g, '')
    // Remove color codes
    .replace(/\u001b\[[0-9;]*m/g, '')
    .replace(/\x1b\[[0-9;]*m/g, '')
    // Clean up any remaining escape characters
    .replace(/\u001b/g, '')
    .replace(/\x1b/g, '');

  // Step 3: Clean up carriage returns and newlines
  const cleanNewlines = removeAnsi
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n');

  // Step 4: Add newlines at key breakpoints while preserving paths
  const formatOutput = cleanNewlines
    // Preserve prompt line
    .replace(/^([~\/][^\n❯]+)❯/m, '$1\n❯')
    // Add newline before command output indicators
    .replace(/(?<!^|\n)>/g, '\n>')
    // Add newline before error keywords without breaking paths
    .replace(/(?<!^|\n|\w)(error|failed|warning|Error|Failed|Warning):/g, '\n$1:')
    // Add newline before 'at' in stack traces without breaking paths
    .replace(/(?<!^|\n|\/)(at\s+(?!async|sync))/g, '\nat ')
    // Ensure 'at async' stays on same line
    .replace(/\bat\s+async/g, 'at async')
    // Add newline before npm error indicators
    .replace(/(?<!^|\n)(npm ERR!)/g, '\n$1');

  // Step 5: Clean up whitespace while preserving intentional spacing
  const cleanSpaces = formatOutput
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');

  // Step 6: Final cleanup
  return cleanSpaces
    .replace(/\n{3,}/g, '\n\n') // Replace multiple newlines with double newlines
    .replace(/:\s+/g, ': ') // Normalize spacing after colons
    .replace(/\s{2,}/g, ' ') // Remove multiple spaces
    .replace(/^\s+|\s+$/g, '') // Trim start and end
    .replace(/\u0000/g, ''); // Remove null characters
}

export function newExxedeShellProcess() {
  return new ExxedeShell();
}

import { webContainerManager } from '~/lib/web-container/manager';

export interface CommandResult {
  success: boolean;
  output: string;
  exitCode?: number;
  error?: string;
}

export interface CommandExecutorOptions {
  onOutput?: (data: string) => void;
  onError?: (error: string) => void;
  onComplete?: (exitCode: number) => void;
  terminal?: {
    cols: number;
    rows: number;
  };
}

export class CommandExecutor {
  private static instance: CommandExecutor;
  private runningProcesses: Map<string, any> = new Map();
  private commandHistory: Map<string, number> = new Map();
  private readonly COMMAND_COOLDOWN = 2000; // 2 seconds between same commands
  private readonly MAX_CONCURRENT_PROCESSES = 3;

  static getInstance(): CommandExecutor {
    if (!CommandExecutor.instance) {
      CommandExecutor.instance = new CommandExecutor();
    }

    return CommandExecutor.instance;
  }

  private getCommandKey(command: string, args: string[]): string {
    return `${command} ${args.join(' ')}`;
  }

  private canExecuteCommand(commandKey: string): boolean {
    const lastExecution = this.commandHistory.get(commandKey);
    const now = Date.now();

    // Check if command was executed recently
    if (lastExecution && now - lastExecution < this.COMMAND_COOLDOWN) {
      console.warn(`⏳ Command "${commandKey}" is on cooldown`);
      return false;
    }

    // Check if we have too many running processes
    if (this.runningProcesses.size >= this.MAX_CONCURRENT_PROCESSES) {
      console.warn(`🚫 Too many processes running (${this.runningProcesses.size}/${this.MAX_CONCURRENT_PROCESSES})`);
      return false;
    }

    return true;
  }

  async executeCommand(
    command: string,
    args: string[] = [],
    options: CommandExecutorOptions = {},
  ): Promise<CommandResult> {
    const { onOutput, onError, onComplete, terminal } = options;
    const commandKey = this.getCommandKey(command, args);

    // Check if command can be executed (deduplication + rate limiting)
    if (!this.canExecuteCommand(commandKey)) {
      const message = `Command "${commandKey}" skipped (cooldown or too many processes)`;

      if (onError) {
        onError(message);
      }

      return {
        success: false,
        output: '',
        error: message,
      };
    }

    // Kill oldest process if we're at the limit
    if (this.runningProcesses.size >= this.MAX_CONCURRENT_PROCESSES) {
      const oldestProcessId = Array.from(this.runningProcesses.keys())[0];
      await this.killProcess(oldestProcessId);
    }

    const processId = `${command}-${Date.now()}`;

    try {
      // Executing command in WebContainer

      // Record command execution time
      this.commandHistory.set(commandKey, Date.now());

      // Spawn the process with terminal configuration
      const process = await webContainerManager.spawn(command, args, {
        terminal: terminal || { cols: 80, rows: 24 },
      });

      this.runningProcesses.set(processId, process);

      // Collect output
      let output = '';
      let hasError = false;

      // Handle process output stream
      if (process.output) {
        try {
          // Use pipeTo for better stream handling
          const writableStream = new WritableStream({
            write(chunk) {
              // Handle different chunk types
              let text = '';

              if (typeof chunk === 'string') {
                text = chunk;
              } else if (chunk instanceof Uint8Array) {
                const decoder = new TextDecoder();
                text = decoder.decode(chunk);
              } else if (chunk && typeof chunk.toString === 'function') {
                text = chunk.toString();
              } else {
                console.warn('Unknown chunk type:', typeof chunk, chunk);
                return;
              }

              output += text;

              // Send output to terminal if callback provided
              if (onOutput) {
                onOutput(text);
              }
            },
            close() {
              console.log(`✅ Stream closed for process: ${processId}`);
            },
            abort(error) {
              hasError = true;

              const errorMsg = `Stream aborted: ${error instanceof Error ? error.message : 'Unknown error'}`;
              console.error(errorMsg);

              if (onError) {
                onError(errorMsg);
              }
            },
          });

          // Pipe output to our writable stream
          process.output.pipeTo(writableStream).catch((error) => {
            hasError = true;

            const errorMsg = `Stream pipe error: ${error instanceof Error ? error.message : 'Unknown error'}`;
            console.error(errorMsg);

            if (onError) {
              onError(errorMsg);
            }
          });
        } catch (error) {
          hasError = true;

          const errorMsg = `Stream setup error: ${error instanceof Error ? error.message : 'Unknown error'}`;
          console.error(errorMsg);

          if (onError) {
            onError(errorMsg);
          }
        }
      }

      // Wait for process to complete
      const exitCode = await process.exit;

      // Clean up
      this.runningProcesses.delete(processId);

      // Notify completion
      if (onComplete) {
        onComplete(exitCode);
      }

      // Command completed

      return {
        success: exitCode === 0 && !hasError,
        output,
        exitCode,
        error: hasError ? 'Stream processing error' : undefined,
      };
    } catch (error) {
      // Clean up
      this.runningProcesses.delete(processId);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error(`❌ Command failed: ${command}`, errorMessage);

      if (onError) {
        onError(errorMessage);
      }

      return {
        success: false,
        output: '',
        error: errorMessage,
      };
    }
  }

  async killProcess(processId: string): Promise<boolean> {
    const process = this.runningProcesses.get(processId);

    if (process && process.kill) {
      try {
        process.kill();
        this.runningProcesses.delete(processId);

        return true;
      } catch (error) {
        console.error('Failed to kill process:', error);
        return false;
      }
    }

    return false;
  }

  getRunningProcesses(): string[] {
    return Array.from(this.runningProcesses.keys());
  }

  killAllProcesses(): void {
    this.runningProcesses.forEach((process, id) => {
      try {
        if (process.kill) {
          process.kill();
        }
      } catch (error) {
        console.error(`Failed to kill process ${id}:`, error);
      }
    });
    this.runningProcesses.clear();
  }
}

export const commandExecutor = CommandExecutor.getInstance();

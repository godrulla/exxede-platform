import { webContainerManager } from '~/lib/web-container/manager';
import type { ActionCallbackData } from './message-parser';
import type { ExxedeAction, FileAction, ShellAction, StartAction, ActionResult } from '~/types/exxede-actions';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('ExxedeActionRunner');

export class ExxedeActionRunner {
  private actions: ActionCallbackData[] = [];
  private isRunning = false;
  private webContainer: any = null;

  constructor(private getTerminal?: () => any) {}

  async initialize() {
    try {
      this.webContainer = await webContainerManager.getContainer();
      logger.debug('WebContainer inicializado para ActionRunner');
    } catch (error) {
      logger.error('Error al inicializar WebContainer:', error);
      throw error;
    }
  }

  async addAction(data: ActionCallbackData): Promise<void> {
    logger.debug(`Agregando acción: ${data.action.type}`, data);
    this.actions.push(data);
  }

  async runAction(data: ActionCallbackData, isStreaming: boolean = false): Promise<ActionResult> {
    const { action } = data;

    try {
      logger.debug(`Ejecutando acción: ${action.type}`, { isStreaming, action });

      switch (action.type) {
        case 'file':
          return await this.executeFileAction(action as FileAction, isStreaming);
        case 'shell':
          return await this.executeShellAction(action as ShellAction, isStreaming);
        case 'start':
          return await this.executeStartAction(action as StartAction, isStreaming);
        default:
          throw new Error(`Tipo de acción no soportado: ${(action as any).type}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      logger.error(`Error ejecutando acción ${action.type}:`, error);

      return {
        success: false,
        error: errorMessage,
        message: `Error al ejecutar ${action.type}: ${errorMessage}`,
      };
    }
  }

  private async executeFileAction(action: FileAction, isStreaming: boolean): Promise<ActionResult> {
    if (!this.webContainer) {
      await this.initialize();
    }

    const { filePath, content } = action;

    try {
      // Use webContainerManager to write files consistently
      await webContainerManager.writeFile(filePath, content);

      const successMessage = isStreaming ? `Actualizando archivo: ${filePath}` : `Archivo creado: ${filePath}`;

      logger.debug(successMessage);

      return {
        success: true,
        message: successMessage,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      logger.error(`Error creando archivo ${filePath}:`, error);

      return {
        success: false,
        error: errorMessage,
        message: `Error al crear archivo ${filePath}: ${errorMessage}`,
      };
    }
  }

  private async executeShellAction(action: ShellAction, isStreaming: boolean): Promise<ActionResult> {
    if (!this.webContainer) {
      await this.initialize();
    }

    const { content: command } = action;

    try {
      logger.debug(`Ejecutando comando: ${command}`, { isStreaming });

      // Split command and arguments properly, handling quoted arguments
      const parts = command.trim().split(/\s+/);
      const cmd = parts[0];
      const args = parts.slice(1);

      const terminal = this.getTerminal?.();

      return new Promise((resolve) => {
        const process = this.webContainer.spawn(cmd, args, {
          cwd: '/project', // Always run commands in the project directory
        });

        let output = '';

        // Pipe output to terminal if available
        if (terminal) {
          process.output.pipeTo(
            new WritableStream({
              write(data) {
                terminal.write(data);
                output += data;
              },
            }),
          );
        }

        process.exit
          .then((exitCode: number) => {
            const successMessage =
              exitCode === 0
                ? `Comando ejecutado: ${command}`
                : `Comando completado con código ${exitCode}: ${command}`;

            resolve({
              success: exitCode === 0,
              message: successMessage,
            });
          })
          .catch((error: Error) => {
            resolve({
              success: false,
              error: error.message,
              message: `Error al ejecutar comando ${command}: ${error.message}`,
            });
          });
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      logger.error(`Error ejecutando comando ${command}:`, error);

      return {
        success: false,
        error: errorMessage,
        message: `Error al ejecutar comando ${command}: ${errorMessage}`,
      };
    }
  }

  private async executeStartAction(action: StartAction, isStreaming: boolean): Promise<ActionResult> {
    /*
     * Start action is typically used to start development servers
     * For now, we'll treat it as a shell action
     */
    return this.executeShellAction(
      {
        type: 'shell',
        content: action.content,
      },
      isStreaming,
    );
  }

  abortAllActions(): void {
    logger.debug('Abortando todas las acciones');
    this.actions = [];
    this.isRunning = false;
  }

  getActions(): ActionCallbackData[] {
    return [...this.actions];
  }

  clearActions(): void {
    this.actions = [];
  }
}

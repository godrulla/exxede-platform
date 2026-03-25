import type { WebContainer } from '@webcontainer/api';
import type { ITerminal } from '~/types/terminal';

export interface ActionCallbackData {
  messageId: string;
  action: {
    type: 'file' | 'shell' | 'start';
    filePath?: string;
    content?: string;
    command?: string;
  };
}

export interface ArtifactCallbackData {
  messageId: string;
  title: string;
  id: string;
  type?: string;
}

export class ActionRunner {
  private webcontainer: Promise<WebContainer>;
  private getTerminal: () => ITerminal | undefined;

  constructor(webcontainer: Promise<WebContainer>, getTerminal: () => ITerminal | undefined) {
    this.webcontainer = webcontainer;
    this.getTerminal = getTerminal;
  }

  async addAction(data: ActionCallbackData): Promise<void> {
    // Store action for later execution
    console.log('Action added:', data);
  }

  async runAction(data: ActionCallbackData, isStreaming: boolean = false): Promise<void> {
    const { action } = data;
    
    try {
      const container = await this.webcontainer;
      
      switch (action.type) {
        case 'file':
          if (action.filePath && action.content !== undefined) {
            await this.writeFile(container, action.filePath, action.content);
          }
          break;
          
        case 'shell':
          if (action.command) {
            await this.executeCommand(container, action.command);
          }
          break;
          
        case 'start':
          // Handle dev server start
          if (action.command) {
            await this.executeCommand(container, action.command);
          }
          break;
          
        default:
          console.warn('Unknown action type:', action.type);
      }
    } catch (error) {
      console.error('Action execution failed:', error);
      throw error;
    }
  }

  private async writeFile(container: WebContainer, filePath: string, content: string): Promise<void> {
    try {
      // Normalize path - ensure it starts with /project if it doesn't already
      let normalizedPath = filePath;
      if (!normalizedPath.startsWith('/')) {
        normalizedPath = '/project/' + normalizedPath;
      } else if (normalizedPath.startsWith('/project/')) {
        // Already has /project prefix
      } else {
        // Has leading slash but not /project
        normalizedPath = '/project' + normalizedPath;
      }

      // Ensure parent directories exist
      const pathParts = normalizedPath.split('/');
      const fileName = pathParts.pop();
      const dirPath = pathParts.join('/');
      
      if (dirPath && dirPath !== '/project') {
        await container.fs.mkdir(dirPath, { recursive: true });
      }
      
      // Write the file
      await container.fs.writeFile(normalizedPath, content);
      
      // Log to terminal if available
      const terminal = this.getTerminal();
      if (terminal) {
        terminal.writeln(`\x1b[32m✓ Created file: ${normalizedPath}\x1b[0m`);
      }
      
      console.log('File written successfully:', normalizedPath);
    } catch (error) {
      console.error('Failed to write file:', error);
      throw error;
    }
  }

  private async executeCommand(container: WebContainer, command: string): Promise<void> {
    try {
      const terminal = this.getTerminal();
      
      if (terminal) {
        terminal.writeln(`\x1b[36m$ ${command}\x1b[0m`);
      }
      
      // Parse command and arguments
      const [cmd, ...args] = command.split(' ');
      
      // Execute command in WebContainer
      const process = await container.spawn(cmd, args, {
        cwd: '/project',
        terminal: {
          cols: terminal?.cols || 80,
          rows: terminal?.rows || 24,
        },
      });

      // Stream output to terminal
      if (terminal) {
        process.output.pipeTo(new WritableStream({
          write(data) {
            const text = new TextDecoder().decode(data);
            terminal.write(text);
          }
        }));
      }

      // Wait for process to complete
      const exitCode = await process.exit;
      
      if (terminal) {
        const color = exitCode === 0 ? '\x1b[32m' : '\x1b[31m';
        terminal.writeln(`\n${color}Process exited with code ${exitCode}\x1b[0m`);
      }
      
      console.log('Command executed:', command, 'Exit code:', exitCode);
    } catch (error) {
      console.error('Failed to execute command:', error);
      
      const terminal = this.getTerminal();
      if (terminal) {
        terminal.writeln(`\x1b[31mError executing command: ${error}\x1b[0m`);
      }
      
      throw error;
    }
  }
}
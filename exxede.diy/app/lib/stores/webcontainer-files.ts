import { atom, map, type MapStore } from 'nanostores';
import type { WebContainer } from '@webcontainer/api';
import { WORK_DIR } from '~/utils/constants';

export interface FileTreeItem {
  type: 'file' | 'directory';
  content?: string;
  isBinary?: boolean;
}

export type FileMap = Record<string, FileTreeItem>;

export interface FileModification {
  path: string;
  originalContent: string;
  newContent: string;
  timestamp: Date;
}

export class FilesStore {
  files: MapStore<FileMap> = map({});
  private webcontainer: Promise<WebContainer>;
  private fileModifications = new Map<string, FileModification>();
  
  constructor(webcontainer: Promise<WebContainer>) {
    this.webcontainer = webcontainer;
  }

  get filesCount(): number {
    return Object.keys(this.files.get()).length;
  }

  async loadFileTree(): Promise<void> {
    try {
      const container = await this.webcontainer;
      const tree = await this.readDirectory(container, WORK_DIR);
      this.files.set(tree);
    } catch (error) {
      console.error('Failed to load file tree:', error);
    }
  }

  private async readDirectory(container: WebContainer, dirPath: string): Promise<FileMap> {
    const tree: FileMap = {};
    
    try {
      const entries = await container.fs.readdir(dirPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = `${dirPath}/${entry.name}`;
        
        if (entry.isDirectory()) {
          tree[fullPath] = {
            type: 'directory'
          };
          
          // Recursively read subdirectories
          const subTree = await this.readDirectory(container, fullPath);
          Object.assign(tree, subTree);
        } else if (entry.isFile()) {
          try {
            const content = await container.fs.readFile(fullPath, 'utf8');
            tree[fullPath] = {
              type: 'file',
              content,
              isBinary: false
            };
          } catch (error) {
            // If reading as text fails, it might be binary
            tree[fullPath] = {
              type: 'file',
              content: '',
              isBinary: true
            };
          }
        }
      }
    } catch (error) {
      console.error(`Failed to read directory ${dirPath}:`, error);
    }
    
    return tree;
  }

  async saveFile(filePath: string, content: string): Promise<void> {
    try {
      const container = await this.webcontainer;
      
      // Ensure directory exists
      const dirPath = filePath.substring(0, filePath.lastIndexOf('/'));
      if (dirPath && dirPath !== WORK_DIR) {
        await container.fs.mkdir(dirPath, { recursive: true });
      }
      
      // Write file
      await container.fs.writeFile(filePath, content, 'utf8');
      
      // Update local state
      const currentFiles = this.files.get();
      currentFiles[filePath] = {
        type: 'file',
        content,
        isBinary: false
      };
      this.files.set({ ...currentFiles });
      
      // Clear modification tracking
      this.fileModifications.delete(filePath);
      
      console.log('File saved successfully:', filePath);
    } catch (error) {
      console.error('Failed to save file:', error);
      throw error;
    }
  }

  async createFile(filePath: string, content: string = ''): Promise<void> {
    try {
      const container = await this.webcontainer;
      
      // Ensure directory exists
      const dirPath = filePath.substring(0, filePath.lastIndexOf('/'));
      if (dirPath && dirPath !== WORK_DIR) {
        await container.fs.mkdir(dirPath, { recursive: true });
      }
      
      // Create file
      await container.fs.writeFile(filePath, content, 'utf8');
      
      // Update local state
      const currentFiles = this.files.get();
      currentFiles[filePath] = {
        type: 'file',
        content,
        isBinary: false
      };
      this.files.set({ ...currentFiles });
      
      console.log('File created successfully:', filePath);
    } catch (error) {
      console.error('Failed to create file:', error);
      throw error;
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      const container = await this.webcontainer;
      await container.fs.unlink(filePath);
      
      // Update local state
      const currentFiles = this.files.get();
      delete currentFiles[filePath];
      this.files.set({ ...currentFiles });
      
      // Clear modification tracking
      this.fileModifications.delete(filePath);
      
      console.log('File deleted successfully:', filePath);
    } catch (error) {
      console.error('Failed to delete file:', error);
      throw error;
    }
  }

  async createDirectory(dirPath: string): Promise<void> {
    try {
      const container = await this.webcontainer;
      await container.fs.mkdir(dirPath, { recursive: true });
      
      // Update local state
      const currentFiles = this.files.get();
      currentFiles[dirPath] = {
        type: 'directory'
      };
      this.files.set({ ...currentFiles });
      
      console.log('Directory created successfully:', dirPath);
    } catch (error) {
      console.error('Failed to create directory:', error);
      throw error;
    }
  }

  getFile(filePath: string): FileTreeItem | undefined {
    const files = this.files.get();
    return files[filePath];
  }

  getFileContent(filePath: string): string {
    const file = this.getFile(filePath);
    return file?.content || '';
  }

  trackFileModification(filePath: string, originalContent: string, newContent: string): void {
    this.fileModifications.set(filePath, {
      path: filePath,
      originalContent,
      newContent,
      timestamp: new Date()
    });
  }

  getFileModifications(): FileModification[] {
    return Array.from(this.fileModifications.values());
  }

  resetFileModifications(): void {
    this.fileModifications.clear();
  }

  isFileModified(filePath: string): boolean {
    return this.fileModifications.has(filePath);
  }
}
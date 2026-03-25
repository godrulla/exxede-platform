// Import/Export Service for Exxede.diy
import { logService, logError, logInfo } from './logService';
import type { Project, FileNode } from '~/lib/stores/workbench';
import type { FileMap } from '~/lib/stores/files';
import JSZip from 'jszip';

export interface ExportOptions {
  includeNodeModules?: boolean;
  includeDotFiles?: boolean;
  includeGitFiles?: boolean;
  format: 'zip' | 'json' | 'tar';
  compression?: boolean;
}

export interface ImportOptions {
  overwriteExisting?: boolean;
  createBackup?: boolean;
  validateStructure?: boolean;
  sanitizeFileNames?: boolean;
}

export interface ExportResult {
  success: boolean;
  data?: Blob | string;
  filename: string;
  size: number;
  error?: string;
}

export interface ImportResult {
  success: boolean;
  filesImported: number;
  filesSkipped: number;
  errors: string[];
  project?: Project;
}

export class ImportExportServiceImpl {
  private static instance: ImportExportServiceImpl;

  private constructor() {}

  static getInstance(): ImportExportServiceImpl {
    if (!ImportExportServiceImpl.instance) {
      ImportExportServiceImpl.instance = new ImportExportServiceImpl();
    }

    return ImportExportServiceImpl.instance;
  }

  // Export project as ZIP
  async exportProjectAsZip(
    project: Project,
    files: FileMap,
    options: ExportOptions = { format: 'zip', compression: true },
  ): Promise<ExportResult> {
    try {
      logInfo('Starting project export as ZIP', { projectId: project.id, projectName: project.name });

      const zip = new JSZip();
      let totalSize = 0;
      let filesAdded = 0;

      // Add project metadata
      const metadata = {
        name: project.name,
        description: project.description,
        type: project.type,
        framework: project.framework,
        language: project.language,
        exportedAt: new Date().toISOString(),
        version: '1.0.0',
      };

      zip.file('exxede-project.json', JSON.stringify(metadata, null, 2));

      // Process files
      for (const [path, fileData] of Object.entries(files)) {
        if (!this.shouldIncludeFile(path, options)) {
          continue;
        }

        if (fileData.type === 'file') {
          const content = fileData.binary ? this.base64ToBlob(fileData.content) : fileData.content;

          zip.file(path, content);
          totalSize += fileData.size || 0;
          filesAdded++;
        } else if (fileData.type === 'folder') {
          zip.folder(path);
        }
      }

      // Generate ZIP
      const blob = await zip.generateAsync({
        type: 'blob',
        compression: options.compression ? 'DEFLATE' : 'STORE',
        compressionOptions: {
          level: 6,
        },
      });

      const filename = `${this.sanitizeFilename(project.name)}_${Date.now()}.zip`;

      logInfo('Project export completed successfully', {
        projectId: project.id,
        filesAdded,
        totalSize,
        compressedSize: blob.size,
        filename,
      });

      return {
        success: true,
        data: blob,
        filename,
        size: blob.size,
      };
    } catch (error) {
      const errorMsg = `Failed to export project: ${error}`;
      logError(errorMsg, { projectId: project.id, error });

      return {
        success: false,
        filename: '',
        size: 0,
        error: errorMsg,
      };
    }
  }

  // Export project as JSON
  async exportProjectAsJson(
    project: Project,
    files: FileMap,
    options: ExportOptions = { format: 'json' },
  ): Promise<ExportResult> {
    try {
      logInfo('Starting project export as JSON', { projectId: project.id });

      const exportData = {
        metadata: {
          name: project.name,
          description: project.description,
          type: project.type,
          framework: project.framework,
          language: project.language,
          exportedAt: new Date().toISOString(),
          version: '1.0.0',
        },
        files: this.filterFiles(files, options),
        dependencies: project.dependencies || {},
        scripts: project.scripts || {},
      };

      const jsonString = JSON.stringify(exportData, null, 2);
      const filename = `${this.sanitizeFilename(project.name)}_${Date.now()}.json`;

      logInfo('Project export as JSON completed', {
        projectId: project.id,
        size: jsonString.length,
        filename,
      });

      return {
        success: true,
        data: jsonString,
        filename,
        size: jsonString.length,
      };
    } catch (error) {
      const errorMsg = `Failed to export project as JSON: ${error}`;
      logError(errorMsg, { projectId: project.id, error });

      return {
        success: false,
        filename: '',
        size: 0,
        error: errorMsg,
      };
    }
  }

  // Import project from ZIP
  async importProjectFromZip(
    zipFile: File,
    options: ImportOptions = { overwriteExisting: false, validateStructure: true },
  ): Promise<ImportResult> {
    try {
      logInfo('Starting project import from ZIP', { filename: zipFile.name, size: zipFile.size });

      const zip = await JSZip.loadAsync(zipFile);
      const files: FileMap = {};
      let filesImported = 0;
      let filesSkipped = 0;
      const errors: string[] = [];

      // Check for project metadata
      let projectMetadata: any = {};
      const metadataFile = zip.file('exxede-project.json');

      if (metadataFile) {
        try {
          const metadataContent = await metadataFile.async('string');
          projectMetadata = JSON.parse(metadataContent);
        } catch (error) {
          errors.push('Failed to parse project metadata');
        }
      }

      // Process all files
      for (const [path, zipEntry] of Object.entries(zip.files)) {
        if (zipEntry.dir) {
          files[path] = {
            content: '',
            type: 'folder',
            modified: false,
            lastModified: zipEntry.date || new Date(),
          };
          continue;
        }

        if (path === 'exxede-project.json') {
          continue; // Skip metadata file
        }

        try {
          const isBinary = this.isBinaryFile(path);
          const content = isBinary ? await zipEntry.async('base64') : await zipEntry.async('string');

          files[path] = {
            content,
            type: 'file',
            modified: false,
            size: content.length,
            lastModified: zipEntry.date || new Date(),
            binary: isBinary,
            language: this.detectLanguage(path),
          };

          filesImported++;
        } catch (error) {
          errors.push(`Failed to process file ${path}: ${error}`);
          filesSkipped++;
        }
      }

      // Create project object
      const project: Project = {
        id: `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: projectMetadata.name || this.extractProjectName(zipFile.name),
        description: projectMetadata.description || '',
        path: '/',
        type: projectMetadata.type || 'web',
        framework: projectMetadata.framework,
        language: projectMetadata.language,
        files: this.convertToFileNodes(files),
        dependencies: projectMetadata.dependencies || {},
        scripts: projectMetadata.scripts || {},
        createdAt: new Date(),
        lastModified: new Date(),
      };

      logInfo('Project import from ZIP completed', {
        projectId: project.id,
        filesImported,
        filesSkipped,
        errorsCount: errors.length,
      });

      return {
        success: true,
        filesImported,
        filesSkipped,
        errors,
        project,
      };
    } catch (error) {
      const errorMsg = `Failed to import project from ZIP: ${error}`;
      logError(errorMsg, { filename: zipFile.name, error });

      return {
        success: false,
        filesImported: 0,
        filesSkipped: 0,
        errors: [errorMsg],
      };
    }
  }

  // Import project from JSON
  async importProjectFromJson(
    jsonFile: File,
    options: ImportOptions = { overwriteExisting: false, validateStructure: true },
  ): Promise<ImportResult> {
    try {
      logInfo('Starting project import from JSON', { filename: jsonFile.name });

      const jsonContent = await jsonFile.text();
      const projectData = JSON.parse(jsonContent);

      // Validate structure
      if (options.validateStructure && !this.validateJsonStructure(projectData)) {
        throw new Error('Invalid project JSON structure');
      }

      const files: FileMap = projectData.files || {};
      const filesImported = Object.keys(files).length;

      // Create project object
      const project: Project = {
        id: `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        name: projectData.metadata?.name || this.extractProjectName(jsonFile.name),
        description: projectData.metadata?.description || '',
        path: '/',
        type: projectData.metadata?.type || 'web',
        framework: projectData.metadata?.framework,
        language: projectData.metadata?.language,
        files: this.convertToFileNodes(files),
        dependencies: projectData.dependencies || {},
        scripts: projectData.scripts || {},
        createdAt: new Date(),
        lastModified: new Date(),
      };

      logInfo('Project import from JSON completed', {
        projectId: project.id,
        filesImported,
      });

      return {
        success: true,
        filesImported,
        filesSkipped: 0,
        errors: [],
        project,
      };
    } catch (error) {
      const errorMsg = `Failed to import project from JSON: ${error}`;
      logError(errorMsg, { filename: jsonFile.name, error });

      return {
        success: false,
        filesImported: 0,
        filesSkipped: 0,
        errors: [errorMsg],
      };
    }
  }

  // Download file helper
  downloadFile(data: Blob | string, filename: string, mimeType: string = 'application/octet-stream'): void {
    try {
      const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      setTimeout(() => URL.revokeObjectURL(url), 100);

      logInfo('File download initiated', { filename, size: blob.size });
    } catch (error) {
      logError('Failed to download file', { filename, error });
    }
  }

  // Private helper methods
  private shouldIncludeFile(path: string, options: ExportOptions): boolean {
    if (!options.includeNodeModules && path.includes('node_modules/')) {
      return false;
    }

    if (!options.includeDotFiles && path.startsWith('.') && path !== './') {
      return false;
    }

    if (!options.includeGitFiles && (path.includes('.git/') || path === '.git')) {
      return false;
    }

    return true;
  }

  private filterFiles(files: FileMap, options: ExportOptions): FileMap {
    const filtered: FileMap = {};

    for (const [path, fileData] of Object.entries(files)) {
      if (this.shouldIncludeFile(path, options)) {
        filtered[path] = fileData;
      }
    }

    return filtered;
  }

  private sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-z0-9\-_]/gi, '_')
      .replace(/_{2,}/g, '_')
      .replace(/^_|_$/g, '');
  }

  private extractProjectName(filename: string): string {
    return (
      filename
        .replace(/\.(zip|json|tar)$/i, '')
        .replace(/[^a-z0-9\-_\s]/gi, '')
        .trim() || 'Imported Project'
    );
  }

  private isBinaryFile(path: string): boolean {
    const ext = path.split('.').pop()?.toLowerCase() || '';
    const binaryExtensions = [
      'jpg',
      'jpeg',
      'png',
      'gif',
      'bmp',
      'ico',
      'svg',
      'mp3',
      'mp4',
      'avi',
      'mov',
      'wmv',
      'flv',
      'pdf',
      'doc',
      'docx',
      'xls',
      'xlsx',
      'zip',
      'rar',
      '7z',
      'tar',
      'gz',
      'exe',
      'dll',
      'so',
      'dylib',
    ];

    return binaryExtensions.includes(ext);
  }

  private detectLanguage(path: string): string {
    const ext = path.split('.').pop()?.toLowerCase() || '';
    const languageMap: Record<string, string> = {
      js: 'javascript',
      jsx: 'javascriptreact',
      ts: 'typescript',
      tsx: 'typescriptreact',
      py: 'python',
      html: 'html',
      css: 'css',
      json: 'json',
      md: 'markdown',
    };

    return languageMap[ext] || 'plaintext';
  }

  private base64ToBlob(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);

    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return bytes;
  }

  private convertToFileNodes(files: FileMap): FileNode[] {
    const nodes: FileNode[] = [];
    const processed = new Set<string>();

    for (const [path, fileData] of Object.entries(files)) {
      if (processed.has(path)) {
        continue;
      }

      const parts = path.split('/');
      const name = parts[parts.length - 1];

      nodes.push({
        name,
        type: fileData.type,
        content: fileData.content,
        path,
        expanded: false,
      });

      processed.add(path);
    }

    return nodes;
  }

  private validateJsonStructure(data: any): boolean {
    return (
      typeof data === 'object' &&
      data.metadata &&
      typeof data.metadata === 'object' &&
      data.files &&
      typeof data.files === 'object'
    );
  }

  // Export settings
  async exportSettings(): Promise<any> {
    try {
      logInfo('Exporting settings');
      const settings = {
        providers: localStorage.getItem('providers-settings') || '{}',
        theme: localStorage.getItem('theme') || 'dark',
        language: localStorage.getItem('language') || 'es',
        models: localStorage.getItem('selected-models') || '{}',
        enabledModels: localStorage.getItem('enabled-models') || '[]',
        exportedAt: new Date().toISOString(),
      };
      return settings;
    } catch (error) {
      logError('Failed to export settings', { error });
      throw error;
    }
  }

  // Import settings
  async importSettings(settings: any): Promise<void> {
    try {
      logInfo('Importing settings');
      if (settings.providers) {
        localStorage.setItem('providers-settings', settings.providers);
      }
      if (settings.theme) {
        localStorage.setItem('theme', settings.theme);
      }
      if (settings.language) {
        localStorage.setItem('language', settings.language);
      }
      if (settings.models) {
        localStorage.setItem('selected-models', settings.models);
      }
      if (settings.enabledModels) {
        localStorage.setItem('enabled-models', settings.enabledModels);
      }
      logInfo('Settings imported successfully');
    } catch (error) {
      logError('Failed to import settings', { error });
      throw error;
    }
  }

  // Export all chats
  async exportAllChats(db?: IDBDatabase): Promise<any[]> {
    try {
      logInfo('Exporting all chats');
      if (!db) {
        throw new Error('Database not available');
      }
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['chats'], 'readonly');
        const store = transaction.objectStore('chats');
        const request = store.getAll();
        
        request.onsuccess = () => {
          const chats = request.result || [];
          logInfo(`Exported ${chats.length} chats`);
          resolve(chats);
        };
        
        request.onerror = () => {
          logError('Failed to export chats', { error: request.error });
          reject(request.error);
        };
      });
    } catch (error) {
      logError('Failed to export all chats', { error });
      throw error;
    }
  }

  // Delete all chats
  async deleteAllChats(db?: IDBDatabase): Promise<void> {
    try {
      logInfo('Deleting all chats');
      if (!db) {
        throw new Error('Database not available');
      }
      
      return new Promise((resolve, reject) => {
        const transaction = db.transaction(['chats'], 'readwrite');
        const store = transaction.objectStore('chats');
        const request = store.clear();
        
        request.onsuccess = () => {
          logInfo('All chats deleted successfully');
          resolve();
        };
        
        request.onerror = () => {
          logError('Failed to delete chats', { error: request.error });
          reject(request.error);
        };
      });
    } catch (error) {
      logError('Failed to delete all chats', { error });
      throw error;
    }
  }

  // Reset all settings
  async resetAllSettings(db?: IDBDatabase): Promise<void> {
    try {
      logInfo('Resetting all settings to defaults');
      
      // Clear localStorage settings
      const keysToRemove = [
        'providers-settings',
        'theme',
        'language',
        'selected-models',
        'enabled-models',
        'exxede-workbench',
        'exxede-files',
      ];
      
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      // Set default values
      localStorage.setItem('theme', 'dark');
      localStorage.setItem('language', 'es');
      
      logInfo('Settings reset to defaults');
    } catch (error) {
      logError('Failed to reset settings', { error });
      throw error;
    }
  }

  // Import API keys
  importAPIKeys(apiKeysData: any): Record<string, string> {
    try {
      logInfo('Importing API keys');
      const apiKeys: Record<string, string> = {};
      
      if (typeof apiKeysData === 'object' && apiKeysData !== null) {
        Object.entries(apiKeysData).forEach(([key, value]) => {
          if (typeof value === 'string' && value.trim()) {
            apiKeys[key] = value;
          }
        });
      }
      
      logInfo(`Imported ${Object.keys(apiKeys).length} API keys`);
      return apiKeys;
    } catch (error) {
      logError('Failed to import API keys', { error });
      throw error;
    }
  }

  // Create API keys template
  createAPIKeysTemplate(): any {
    return {
      OPENAI_API_KEY: '',
      ANTHROPIC_API_KEY: '',
      GROQ_API_KEY: '',
      GOOGLE_AI_STUDIO_API_KEY: '',
      DEEPSEEK_API_KEY: '',
      MISTRAL_API_KEY: '',
      COHERE_API_KEY: '',
      GOOGLE_GENERATIVE_AI_API_KEY: '',
      XAI_API_KEY: '',
      HYPERBOLIC_API_KEY: '',
      HUGGINGFACE_API_KEY: '',
      description: 'Add your API keys for the providers you want to use',
      exportedAt: new Date().toISOString(),
    };
  }
}

// Export singleton instance
export const importExportService = ImportExportServiceImpl.getInstance();

// Export class with static methods for backward compatibility
export class ImportExportService {
  private static instance = ImportExportServiceImpl.getInstance();

  static async exportSettings(): Promise<any> {
    return this.instance.exportSettings();
  }

  static async importSettings(settings: any): Promise<void> {
    return this.instance.importSettings(settings);
  }

  static async exportAllChats(db?: IDBDatabase): Promise<any[]> {
    return this.instance.exportAllChats(db);
  }

  static async deleteAllChats(db?: IDBDatabase): Promise<void> {
    return this.instance.deleteAllChats(db);
  }

  static async resetAllSettings(db?: IDBDatabase): Promise<void> {
    return this.instance.resetAllSettings(db);
  }

  static importAPIKeys(apiKeysData: any): Record<string, string> {
    return this.instance.importAPIKeys(apiKeysData);
  }

  static createAPIKeysTemplate(): any {
    return this.instance.createAPIKeysTemplate();
  }
}

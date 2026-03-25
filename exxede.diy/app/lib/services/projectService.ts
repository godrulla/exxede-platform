// Project Service for Exxede.diy
import { logError, logInfo, logDebug } from './logService';
import { importExportService } from './importExportService';
import type { Project, FileNode } from '~/lib/stores/workbench';
import type { FileMap } from '~/lib/stores/files';

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  category: 'web' | 'mobile' | 'desktop' | 'api' | 'fullstack';
  framework?: string;
  language: string;
  files: FileMap;
  dependencies: Record<string, string>;
  scripts: Record<string, string>;
  tags: string[];
  preview?: string;
  documentation?: string;
}

export interface ProjectValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export interface ProjectAnalysis {
  framework: string | null;
  language: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
  packageManager: 'npm' | 'yarn' | 'pnpm' | 'unknown';
  hasTests: boolean;
  hasDocumentation: boolean;
  complexity: 'simple' | 'moderate' | 'complex';
  fileCount: number;
  totalSize: number;
}

export const DEFAULT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'react-vite',
    name: 'React + Vite',
    description: 'Modern React application with Vite',
    category: 'web',
    framework: 'vite',
    language: 'typescript',
    files: {
      'package.json': {
        content: JSON.stringify(
          {
            name: '{{projectName}}',
            version: '0.1.0',
            type: 'module',
            scripts: {
              dev: 'vite',
              build: 'tsc && vite build',
              preview: 'vite preview',
            },
            dependencies: {
              react: '^18.2.0',
              'react-dom': '^18.2.0',
            },
            devDependencies: {
              '@types/react': '^18.2.0',
              '@types/react-dom': '^18.2.0',
              '@vitejs/plugin-react': '^4.0.0',
              typescript: '^5.0.0',
              vite: '^4.4.0',
            },
          },
          null,
          2,
        ),
        type: 'file',
        modified: false,
        language: 'json',
      },
      'src/main.tsx': {
        content: `import React from 'react'\nimport ReactDOM from 'react-dom/client'\nimport App from './App.tsx'\nimport './index.css'\n\nReactDOM.createRoot(document.getElementById('root')!).render(\n  <React.StrictMode>\n    <App />\n  </React.StrictMode>,\n)`,
        type: 'file',
        modified: false,
        language: 'typescriptreact',
      },
    },
    dependencies: {
      react: '^18.2.0',
      'react-dom': '^18.2.0',
    },
    scripts: {
      dev: 'vite',
      build: 'tsc && vite build',
      preview: 'vite preview',
    },
    tags: ['react', 'vite', 'typescript', 'frontend'],
  },
];

export class ProjectService {
  private static instance: ProjectService;
  private templates: Map<string, ProjectTemplate> = new Map();
  private projects: Map<string, Project> = new Map();

  private constructor() {
    this.initializeTemplates();
  }

  static getInstance(): ProjectService {
    if (!ProjectService.instance) {
      ProjectService.instance = new ProjectService();
    }

    return ProjectService.instance;
  }

  private initializeTemplates(): void {
    DEFAULT_TEMPLATES.forEach((template) => {
      this.templates.set(template.id, template);
    });
    logInfo('Project templates initialized', { count: this.templates.size });
  }

  // Template management
  getTemplate(templateId: string): ProjectTemplate | undefined {
    return this.templates.get(templateId);
  }

  getAllTemplates(): ProjectTemplate[] {
    return Array.from(this.templates.values());
  }

  getTemplatesByCategory(category: ProjectTemplate['category']): ProjectTemplate[] {
    return this.getAllTemplates().filter((t) => t.category === category);
  }

  getTemplatesByLanguage(language: string): ProjectTemplate[] {
    return this.getAllTemplates().filter((t) => t.language === language);
  }

  addTemplate(template: ProjectTemplate): void {
    this.templates.set(template.id, template);
    logInfo('Project template added', { templateId: template.id, name: template.name });
  }

  updateTemplate(templateId: string, updates: Partial<ProjectTemplate>): void {
    const template = this.templates.get(templateId);

    if (template) {
      this.templates.set(templateId, { ...template, ...updates });
      logInfo('Project template updated', { templateId, updates });
    }
  }

  removeTemplate(templateId: string): void {
    if (this.templates.delete(templateId)) {
      logInfo('Project template removed', { templateId });
    }
  }

  // Project creation
  async createProject(
    name: string,
    templateId: string,
    options: {
      description?: string;
      customVariables?: Record<string, string>;
    } = {},
  ): Promise<Project> {
    try {
      logInfo('Creating project', { name, templateId, options });

      const template = this.getTemplate(templateId);

      if (!template) {
        throw new Error(`Template '${templateId}' not found`);
      }

      // Generate project ID
      const projectId = `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Process template variables
      const variables = {
        projectName: name,
        ...options.customVariables,
      };

      const processedFiles = this.processTemplateFiles(template.files, variables);
      const fileNodes = this.convertToFileNodes(processedFiles);

      // Create project object
      const project: Project = {
        id: projectId,
        name,
        description: options.description || template.description,
        path: '/',
        type: template.category,
        framework: template.framework,
        language: template.language,
        files: fileNodes,
        dependencies: template.dependencies,
        scripts: template.scripts,
        createdAt: new Date(),
        lastModified: new Date(),
      };

      // Store project
      this.projects.set(projectId, project);

      logInfo('Project created successfully', {
        projectId,
        name,
        templateId,
        fileCount: Object.keys(processedFiles).length,
      });

      return project;
    } catch (error) {
      const errorMsg = `Failed to create project: ${error}`;
      logError(errorMsg, { name, templateId, error });
      throw new Error(errorMsg);
    }
  }

  private processTemplateFiles(files: FileMap, variables: Record<string, string>): FileMap {
    const processedFiles: FileMap = {};

    for (const [path, fileData] of Object.entries(files)) {
      let processedContent = fileData.content;

      // Replace template variables
      for (const [key, value] of Object.entries(variables)) {
        const placeholder = `{{${key}}}`;
        processedContent = processedContent.replace(new RegExp(placeholder, 'g'), value);
      }

      processedFiles[path] = {
        ...fileData,
        content: processedContent,
      };
    }

    return processedFiles;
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

  // Project management
  getProject(projectId: string): Project | undefined {
    return this.projects.get(projectId);
  }

  getAllProjects(): Project[] {
    return Array.from(this.projects.values());
  }

  updateProject(projectId: string, updates: Partial<Project>): void {
    const project = this.projects.get(projectId);

    if (project) {
      const updatedProject = {
        ...project,
        ...updates,
        lastModified: new Date(),
      };
      this.projects.set(projectId, updatedProject);
      logInfo('Project updated', { projectId, updates });
    }
  }

  deleteProject(projectId: string): void {
    if (this.projects.delete(projectId)) {
      logInfo('Project deleted', { projectId });
    }
  }

  // Project validation
  validateProject(project: Project): ProjectValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    const suggestions: string[] = [];

    // Basic validation
    if (!project.name || project.name.trim().length === 0) {
      errors.push('Project name is required');
    }

    if (!project.files || project.files.length === 0) {
      warnings.push('Project has no files');
    }

    // Check for essential files based on project type
    const fileNames = project.files.map((f) => f.name);

    if (project.type === 'web') {
      if (!fileNames.includes('package.json')) {
        warnings.push('Web project should have package.json');
      }

      if (!fileNames.some((name) => name.endsWith('.html'))) {
        suggestions.push('Consider adding an index.html file');
      }
    }

    // Check for naming conventions
    if (project.name.includes(' ')) {
      suggestions.push('Project name should not contain spaces');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions,
    };
  }

  // Project analysis
  analyzeProject(project: Project): ProjectAnalysis {
    const analysis: ProjectAnalysis = {
      framework: project.framework || null,
      language: project.language || 'unknown',
      dependencies: project.dependencies || {},
      devDependencies: {},
      scripts: project.scripts || {},
      packageManager: 'npm',
      hasTests: false,
      hasDocumentation: false,
      complexity: 'simple',
      fileCount: project.files.length,
      totalSize: 0,
    };

    // Analyze files
    for (const file of project.files) {
      if (file.content) {
        analysis.totalSize += file.content.length;
      }

      // Check for specific files
      if (file.name.includes('test') || file.name.includes('spec')) {
        analysis.hasTests = true;
      }

      if (file.name.toLowerCase().includes('readme')) {
        analysis.hasDocumentation = true;
      }

      // Detect package manager
      if (file.name === 'yarn.lock') {
        analysis.packageManager = 'yarn';
      } else if (file.name === 'pnpm-lock.yaml') {
        analysis.packageManager = 'pnpm';
      }
    }

    // Determine complexity
    if (analysis.fileCount > 50 || Object.keys(analysis.dependencies).length > 20) {
      analysis.complexity = 'complex';
    } else if (analysis.fileCount > 10 || Object.keys(analysis.dependencies).length > 5) {
      analysis.complexity = 'moderate';
    }

    return analysis;
  }

  // Project deployment preparation
  async prepareForDeployment(projectId: string): Promise<{
    ready: boolean;
    issues: string[];
    suggestions: string[];
  }> {
    const project = this.getProject(projectId);

    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    const issues: string[] = [];
    const suggestions: string[] = [];

    // Validate project
    const validation = this.validateProject(project);
    issues.push(...validation.errors);
    suggestions.push(...validation.suggestions);

    // Check for build script
    if (!project.scripts?.build) {
      issues.push('No build script found');
    }

    // Check for environment configuration
    const hasEnvFile = project.files.some((f) => f.name.startsWith('.env'));

    if (!hasEnvFile) {
      suggestions.push('Consider adding environment configuration file');
    }

    logDebug('Project deployment preparation', {
      projectId,
      ready: issues.length === 0,
      issueCount: issues.length,
      suggestionCount: suggestions.length,
    });

    return {
      ready: issues.length === 0,
      issues,
      suggestions,
    };
  }

  // Project import/export integration
  async exportProject(projectId: string, format: 'zip' | 'json' = 'zip'): Promise<Blob | string> {
    const project = this.getProject(projectId);

    if (!project) {
      throw new Error(`Project ${projectId} not found`);
    }

    // Convert FileNode[] back to FileMap for export
    const files: FileMap = {};

    for (const node of project.files) {
      files[node.path] = {
        content: node.content || '',
        type: node.type,
        modified: false,
        language: this.detectLanguage(node.path),
      };
    }

    if (format === 'zip') {
      const result = await importExportService.exportProjectAsZip(project, files);

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export failed');
      }

      return result.data;
    } else {
      const result = await importExportService.exportProjectAsJson(project, files);

      if (!result.success || typeof result.data !== 'string') {
        throw new Error(result.error || 'Export failed');
      }

      return result.data;
    }
  }

  async importProject(file: File): Promise<Project> {
    const isZip = file.name.endsWith('.zip');
    const result = isZip
      ? await importExportService.importProjectFromZip(file)
      : await importExportService.importProjectFromJson(file);

    if (!result.success || !result.project) {
      throw new Error(`Import failed: ${result.errors.join(', ')}`);
    }

    // Store imported project
    this.projects.set(result.project.id, result.project);

    logInfo('Project imported successfully', {
      projectId: result.project.id,
      name: result.project.name,
      filesImported: result.filesImported,
    });

    return result.project;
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

  // Project statistics
  getProjectStats(): {
    totalProjects: number;
    byType: Record<string, number>;
    byLanguage: Record<string, number>;
    totalFiles: number;
    averageFiles: number;
  } {
    const projects = this.getAllProjects();
    const byType: Record<string, number> = {};
    const byLanguage: Record<string, number> = {};
    let totalFiles = 0;

    projects.forEach((project) => {
      byType[project.type] = (byType[project.type] || 0) + 1;
      byLanguage[project.language] = (byLanguage[project.language] || 0) + 1;
      totalFiles += project.files.length;
    });

    return {
      totalProjects: projects.length,
      byType,
      byLanguage,
      totalFiles,
      averageFiles: projects.length > 0 ? totalFiles / projects.length : 0,
    };
  }

  // Initialize service
  initialize(): void {
    logInfo('ProjectService initialized');
  }
}

// Export singleton instance
export const projectService = ProjectService.getInstance();

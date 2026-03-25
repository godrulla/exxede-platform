// Template Types for Exxede.diy

export interface Template {
  id: string;
  name: string;
  description: string;
  category: TemplateCategory;
  subcategory?: string;
  author: TemplateAuthor;
  version: string;
  tags: string[];

  // Template Configuration
  framework?: string;
  language: string;
  buildTool?: string;
  packageManager: 'npm' | 'yarn' | 'pnpm' | 'bun';

  // File Structure
  files: TemplateFile[];
  directories: string[];

  // Dependencies
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  peerDependencies?: Record<string, string>;

  // Scripts
  scripts: Record<string, string>;

  // Template Variables
  variables: TemplateVariable[];

  // Preview & Documentation
  preview?: TemplatePreview;
  documentation: TemplateDocumentation;

  // Metadata
  popularity: number;
  downloads: number;
  rating: number;
  lastUpdated: Date;
  createdAt: Date;

  // Requirements
  requirements: TemplateRequirements;

  // Features
  features: string[];

  // Status
  status: 'active' | 'deprecated' | 'beta' | 'experimental';

  // Compatibility
  compatibility: TemplateCompatibility;
}

export type TemplateCategory =
  | 'web-app'
  | 'mobile-app'
  | 'desktop-app'
  | 'api'
  | 'library'
  | 'cli-tool'
  | 'documentation'
  | 'starter-kit'
  | 'boilerplate'
  | 'component'
  | 'plugin'
  | 'theme';

export interface TemplateAuthor {
  name: string;
  email?: string;
  url?: string;
  avatar?: string;
  verified: boolean;
}

export interface TemplateFile {
  path: string;
  content: string;
  type: 'file' | 'directory';
  encoding?: 'utf8' | 'base64' | 'binary';
  template: boolean; // Whether file contains template variables
  required: boolean;
  description?: string;
  language?: string;
}

export interface TemplateVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'multiselect';
  description: string;
  defaultValue?: any;
  required: boolean;
  placeholder?: string;
  validation?: {
    pattern?: string;
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  };
  options?: Array<{
    label: string;
    value: string | number | boolean;
    description?: string;
  }>;
  group?: string;
  conditional?: {
    dependsOn: string;
    value: any;
  };
}

export interface TemplatePreview {
  images: string[];
  liveDemo?: string;
  videoUrl?: string;
  codeDemo?: {
    language: string;
    code: string;
  };
}

export interface TemplateDocumentation {
  readme: string;
  installation: string[];
  usage: string;
  examples: TemplateExample[];
  faq?: TemplateFAQ[];
  troubleshooting?: TemplateTroubleshooting[];
  changelog?: TemplateChangelog[];
  license: string;
}

export interface TemplateExample {
  title: string;
  description: string;
  code: string;
  language: string;
  output?: string;
}

export interface TemplateFAQ {
  question: string;
  answer: string;
  category?: string;
}

export interface TemplateTroubleshooting {
  issue: string;
  solution: string;
  category?: string;
}

export interface TemplateChangelog {
  version: string;
  date: Date;
  changes: TemplateChange[];
}

export interface TemplateChange {
  type: 'added' | 'changed' | 'deprecated' | 'removed' | 'fixed' | 'security';
  description: string;
}

export interface TemplateRequirements {
  nodeVersion?: string;
  platform?: ('windows' | 'macos' | 'linux')[];
  memory?: number; // in MB
  storage?: number; // in MB
  network?: boolean;
  gpu?: boolean;
  docker?: boolean;
  additionalTools?: TemplateRequiredTool[];
}

export interface TemplateRequiredTool {
  name: string;
  version?: string;
  optional: boolean;
  description: string;
  installUrl?: string;
}

export interface TemplateCompatibility {
  browsers?: string[];
  devices?: ('desktop' | 'tablet' | 'mobile')[];
  frameworks?: string[];
  buildTools?: string[];
  deploymentPlatforms?: string[];
}

// Template Creation & Management
export interface TemplateCreationRequest {
  name: string;
  description: string;
  category: TemplateCategory;
  language: string;
  framework?: string;
  files: TemplateFile[];
  variables: TemplateVariable[];
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
  author: Omit<TemplateAuthor, 'verified'>;
  documentation: Omit<TemplateDocumentation, 'changelog'>;
  requirements?: Partial<TemplateRequirements>;
  preview?: TemplatePreview;
  tags: string[];
  features: string[];
}

export interface TemplateUpdateRequest {
  id: string;
  version: string;
  changes: TemplateChange[];
  updates: Partial<
    Pick<
      Template,
      | 'name'
      | 'description'
      | 'files'
      | 'dependencies'
      | 'devDependencies'
      | 'scripts'
      | 'variables'
      | 'documentation'
      | 'preview'
      | 'tags'
      | 'features'
      | 'requirements'
      | 'compatibility'
    >
  >;
}

// Template Usage & Analytics
export interface TemplateUsage {
  templateId: string;
  userId?: string;
  sessionId: string;
  timestamp: Date;
  success: boolean;
  error?: string;
  variables: Record<string, any>;
  generatedFiles: number;
  buildTime: number;
  platform: string;
  version: string;
}

export interface TemplateAnalytics {
  templateId: string;
  totalUsage: number;
  successRate: number;
  averageBuildTime: number;
  popularVariables: Record<string, any>;
  errorReports: TemplateErrorReport[];
  userRatings: TemplateRating[];
  platformUsage: Record<string, number>;
  monthlyTrends: TemplateUsageTrend[];
}

export interface TemplateErrorReport {
  templateId: string;
  userId?: string;
  error: string;
  stackTrace?: string;
  variables: Record<string, any>;
  timestamp: Date;
  resolved: boolean;
  resolution?: string;
}

export interface TemplateRating {
  templateId: string;
  userId?: string;
  rating: number; // 1-5
  review?: string;
  helpful: boolean;
  timestamp: Date;
}

export interface TemplateUsageTrend {
  month: string;
  usage: number;
  uniqueUsers: number;
  successRate: number;
}

// Template Generation
export interface TemplateGenerationContext {
  templateId: string;
  variables: Record<string, any>;
  outputPath: string;
  overwrite: boolean;
  dryRun: boolean;
  excludePatterns?: string[];
  includePatterns?: string[];
  preprocessors?: TemplatePreprocessor[];
  postprocessors?: TemplatePostprocessor[];
}

export interface TemplatePreprocessor {
  name: string;
  pattern: RegExp;
  transform: (content: string, variables: Record<string, any>) => string;
}

export interface TemplatePostprocessor {
  name: string;
  filePattern: string;
  process: (filePath: string, content: string, context: TemplateGenerationContext) => Promise<string>;
}

export interface TemplateGenerationResult {
  success: boolean;
  templateId: string;
  outputPath: string;
  filesGenerated: TemplateGeneratedFile[];
  filesSkipped: string[];
  errors: TemplateGenerationError[];
  warnings: string[];
  buildTime: number;
  totalSize: number;
}

export interface TemplateGeneratedFile {
  path: string;
  size: number;
  checksum: string;
  language: string;
}

export interface TemplateGenerationError {
  file: string;
  error: string;
  line?: number;
  column?: number;
  severity: 'error' | 'warning';
}

// Template Search & Discovery
export interface TemplateSearchQuery {
  query?: string;
  category?: TemplateCategory;
  language?: string;
  framework?: string;
  tags?: string[];
  author?: string;
  minRating?: number;
  sortBy?: 'popularity' | 'rating' | 'recent' | 'name';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface TemplateSearchResult {
  templates: Template[];
  total: number;
  facets: {
    categories: Record<TemplateCategory, number>;
    languages: Record<string, number>;
    frameworks: Record<string, number>;
    tags: Record<string, number>;
  };
  suggestions?: string[];
}

// Template Collections
export interface TemplateCollection {
  id: string;
  name: string;
  description: string;
  curator: TemplateAuthor;
  templates: string[]; // template IDs
  isPublic: boolean;
  tags: string[];
  followers: number;
  createdAt: Date;
  updatedAt: Date;
}

// Type Guards
export function isValidTemplate(template: any): template is Template {
  return (
    typeof template === 'object' &&
    typeof template.id === 'string' &&
    typeof template.name === 'string' &&
    typeof template.language === 'string' &&
    Array.isArray(template.files) &&
    Array.isArray(template.variables)
  );
}

export function isValidTemplateVariable(variable: any): variable is TemplateVariable {
  return (
    typeof variable === 'object' &&
    typeof variable.name === 'string' &&
    typeof variable.type === 'string' &&
    typeof variable.description === 'string' &&
    typeof variable.required === 'boolean'
  );
}

// Utility Functions
export function processTemplateContent(content: string, variables: Record<string, any>): string {
  let processed = content;

  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    processed = processed.replace(regex, String(value));
  }

  return processed;
}

export function validateTemplateVariables(
  variables: Record<string, any>,
  templateVariables: TemplateVariable[],
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  for (const templateVar of templateVariables) {
    if (templateVar.required && !(templateVar.name in variables)) {
      errors.push(`Required variable '${templateVar.name}' is missing`);
      continue;
    }

    const value = variables[templateVar.name];

    if (value === undefined || value === null) {
      continue;
    }

    // Type validation
    const expectedType = templateVar.type;
    const actualType = typeof value;

    if (expectedType === 'string' && actualType !== 'string') {
      errors.push(`Variable '${templateVar.name}' should be a string`);
    } else if (expectedType === 'number' && actualType !== 'number') {
      errors.push(`Variable '${templateVar.name}' should be a number`);
    } else if (expectedType === 'boolean' && actualType !== 'boolean') {
      errors.push(`Variable '${templateVar.name}' should be a boolean`);
    }

    // Validation rules
    if (templateVar.validation) {
      const validation = templateVar.validation;

      if (validation.pattern && typeof value === 'string') {
        const regex = new RegExp(validation.pattern);

        if (!regex.test(value)) {
          errors.push(`Variable '${templateVar.name}' does not match required pattern`);
        }
      }

      if (validation.minLength && typeof value === 'string' && value.length < validation.minLength) {
        errors.push(`Variable '${templateVar.name}' must be at least ${validation.minLength} characters`);
      }

      if (validation.maxLength && typeof value === 'string' && value.length > validation.maxLength) {
        errors.push(`Variable '${templateVar.name}' must be no more than ${validation.maxLength} characters`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Constants
export const TEMPLATE_CATEGORIES: Record<TemplateCategory, string> = {
  'web-app': 'Web Application',
  'mobile-app': 'Mobile Application',
  'desktop-app': 'Desktop Application',
  api: 'API',
  library: 'Library',
  'cli-tool': 'CLI Tool',
  documentation: 'Documentation',
  'starter-kit': 'Starter Kit',
  boilerplate: 'Boilerplate',
  component: 'Component',
  plugin: 'Plugin',
  theme: 'Theme',
} as const;

export const TEMPLATE_VARIABLE_TYPES = ['string', 'number', 'boolean', 'select', 'multiselect'] as const;

export const TEMPLATE_FILE_ENCODINGS = ['utf8', 'base64', 'binary'] as const;

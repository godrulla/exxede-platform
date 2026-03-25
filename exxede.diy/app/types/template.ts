// Template types for Exxede.diy

export interface TemplateFile {
  path: string;
  content: string;
  type: 'file' | 'directory';
}

export interface Template {
  id: string;
  name: string;
  label: string;
  description: string;
  category: string;
  files: Record<string, string>;
  dependencies?: Record<string, string>;
  scripts?: Record<string, string>;
  tags?: string[];
  featured?: boolean;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
  githubRepo?: string;
  icon?: string;
}

export interface TemplateMetadata {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  featured: boolean;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  createdAt: Date;
  updatedAt: Date;
}

export type TemplateCategory =
  | 'web'
  | 'mobile'
  | 'desktop'
  | 'api'
  | 'database'
  | 'ai'
  | 'game'
  | 'utility'
  | 'tutorial';

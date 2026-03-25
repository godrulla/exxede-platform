export interface BusinessModelFramework {
  id: string;
  name: string;
  description: string;
  sections: BusinessModelSection[];
  metadata: {
    industry?: string;
    stage?: 'startup' | 'growth' | 'mature';
    region?: string;
    language?: 'es' | 'en';
  };
}

export interface BusinessModelSection {
  id: string;
  title: string;
  description: string;
  required: boolean;
  fields: BusinessModelField[];
  dependencies?: string[]; // Other section IDs this depends on
  weight: number; // For prioritization (1-10)
}

export interface BusinessModelField {
  id: string;
  name: string;
  type: 'text' | 'textarea' | 'select' | 'multi-select' | 'number' | 'currency' | 'percentage';
  description: string;
  required: boolean;
  options?: string[]; // For select/multi-select
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
  placeholder?: string;
  helpText?: string;
}

export interface BusinessModelData {
  id: string;
  name: string;
  framework: string; // Framework ID
  data: Record<string, any>; // Section data
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    version: string;
    owner: string;
    collaborators?: string[];
  };
  analysis?: BusinessModelAnalysis;
}

export interface BusinessModelAnalysis {
  id: string;
  businessModelId: string;
  timestamp: Date;
  overallScore: number; // 1-100
  sections: SectionAnalysis[];
  recommendations: Recommendation[];
  risks: Risk[];
  opportunities: Opportunity[];
  competitiveAnalysis?: CompetitiveAnalysis;
  financialProjections?: FinancialProjection[];
  summary: string;
}

export interface SectionAnalysis {
  sectionId: string;
  score: number; // 1-100
  completeness: number; // 0-100
  quality: number; // 1-100
  feedback: string;
  improvements: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface Recommendation {
  id: string;
  type: 'strategic' | 'operational' | 'financial' | 'marketing' | 'technical';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  impact: string;
  timeframe: string;
  resources: string[];
  dependencies?: string[];
  kpis: string[];
}

export interface Risk {
  id: string;
  type: 'market' | 'financial' | 'operational' | 'legal' | 'technical' | 'competitive';
  severity: 'critical' | 'high' | 'medium' | 'low';
  probability: 'very-high' | 'high' | 'medium' | 'low' | 'very-low';
  title: string;
  description: string;
  impact: string;
  mitigation: string[];
  indicators: string[];
}

export interface Opportunity {
  id: string;
  type: 'market' | 'product' | 'partnership' | 'technology' | 'geographic';
  potential: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  requirements: string[];
  timeline: string;
  expectedReturn: string;
}

export interface CompetitiveAnalysis {
  competitors: Competitor[];
  marketPosition: 'leader' | 'challenger' | 'follower' | 'niche';
  competitiveAdvantages: string[];
  threats: string[];
  differentiators: string[];
}

export interface Competitor {
  name: string;
  description: string;
  strengths: string[];
  weaknesses: string[];
  marketShare?: number;
  pricing?: string;
  targetMarket?: string;
}

export interface FinancialProjection {
  period: string;
  revenue: number;
  costs: number;
  profit: number;
  cashFlow: number;
  assumptions: string[];
  scenarios: {
    optimistic: number;
    realistic: number;
    pessimistic: number;
  };
}

export interface BusinessModelTemplate {
  id: string;
  name: string;
  description: string;
  framework: BusinessModelFramework;
  industry: string;
  stage: 'startup' | 'growth' | 'mature';
  region: string;
  language: 'es' | 'en';
  popularity: number;
  sampleData?: Partial<BusinessModelData>;
  tags: string[];
}

export interface AnalysisSettings {
  language: 'es' | 'en';
  depth: 'basic' | 'detailed' | 'comprehensive';
  focus: 'financial' | 'market' | 'operations' | 'strategy' | 'all';
  includeCompetitive: boolean;
  includeFinancialProjections: boolean;
  customPrompts?: string[];
  aiProvider?: string;
  industryContext?: string;
  regionalContext?: string;
}

export interface BusinessModelExport {
  format: 'pdf' | 'word' | 'excel' | 'json' | 'markdown';
  sections: string[]; // Section IDs to include
  includeAnalysis: boolean;
  includeRecommendations: boolean;
  includeVisuals: boolean;
  language: 'es' | 'en';
  branding?: {
    logo?: string;
    colors?: {
      primary: string;
      secondary: string;
    };
    companyName?: string;
  };
}

export interface BusinessModelValidation {
  fieldValidation: Record<
    string,
    {
      isValid: boolean;
      errors: string[];
      warnings: string[];
    }
  >;
  sectionValidation: Record<
    string,
    {
      isComplete: boolean;
      completeness: number;
      missingFields: string[];
      issues: string[];
    }
  >;
  overallValidation: {
    isValid: boolean;
    completeness: number;
    criticalIssues: string[];
    warnings: string[];
  };
}

export interface BusinessModelCollaboration {
  businessModelId: string;
  collaborators: {
    userId: string;
    email: string;
    role: 'owner' | 'editor' | 'viewer' | 'commenter';
    permissions: string[];
  }[];
  comments: {
    id: string;
    userId: string;
    sectionId?: string;
    fieldId?: string;
    content: string;
    timestamp: Date;
    resolved: boolean;
    replies?: {
      id: string;
      userId: string;
      content: string;
      timestamp: Date;
    }[];
  }[];
  changes: {
    id: string;
    userId: string;
    timestamp: Date;
    action: 'create' | 'update' | 'delete';
    section: string;
    field?: string;
    oldValue?: any;
    newValue?: any;
  }[];
}

export interface BusinessModelMetrics {
  businessModelId: string;
  timestamp: Date;
  metrics: {
    completeness: number;
    qualityScore: number;
    validationScore: number;
    consistencyScore: number;
    innovationScore: number;
    feasibilityScore: number;
    marketPotentialScore: number;
    competitiveStrengthScore: number;
  };
  trends: {
    period: string;
    values: Record<string, number>;
  }[];
  benchmarks: {
    industry: Record<string, number>;
    stage: Record<string, number>;
    region: Record<string, number>;
  };
}

export interface BusinessModelAIContext {
  businessModelData: BusinessModelData;
  analysisSettings: AnalysisSettings;
  userPrompt?: string;
  previousAnalysis?: BusinessModelAnalysis;
  industryData?: any;
  competitorData?: any;
  marketData?: any;
  userContext?: {
    experience: string;
    goals: string[];
    constraints: string[];
  };
}

export interface BusinessModelAIResponse {
  analysis: BusinessModelAnalysis;
  insights: string[];
  nextSteps: string[];
  questions: string[];
  resources: {
    title: string;
    url: string;
    description: string;
  }[];
  confidence: number;
  reasoning: string;
}

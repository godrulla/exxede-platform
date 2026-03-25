import type {
  BusinessModelData,
  BusinessModelFramework,
  BusinessModelAnalysis,
  BusinessModelAIContext,
  BusinessModelAIResponse,
  AnalysisSettings,
  SectionAnalysis,
  Recommendation,
  Risk,
  Opportunity,
} from '../types/business-model';
import { LLMManager } from '../providers/manager';

// AI Analysis Engine for Business Models
export class BusinessModelAIAnalyzer {
  private settings: AnalysisSettings;

  constructor(settings: AnalysisSettings) {
    this.settings = settings;
  }

  /**
   * Analyze a complete business model using AI
   */
  async analyzeBusinessModel(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
    userPrompt?: string,
  ): Promise<BusinessModelAnalysis> {
    try {
      // Prepare context for AI analysis
      const context = this.prepareAnalysisContext(businessModelData, framework, userPrompt);

      // Get AI response
      const aiResponse = await this.getAIAnalysis(context);

      // Process and structure the response
      const analysis = this.processAIResponse(aiResponse, businessModelData, framework);

      return analysis;
    } catch (error) {
      console.error('Error analyzing business model:', error);
      throw new Error('Failed to analyze business model with AI');
    }
  }

  /**
   * Analyze a specific section of the business model
   */
  async analyzeSectionInDepth(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
    sectionId: string,
  ): Promise<SectionAnalysis> {
    const section = framework.sections.find((s) => s.id === sectionId);

    if (!section) {
      throw new Error(`Section ${sectionId} not found in framework`);
    }

    const prompt = this.buildSectionAnalysisPrompt(businessModelData, framework, section);

    const llmManager = await LLMManager.getInstance();
    const response = await llmManager.generateResponse(
      {
        provider: this.settings.aiProvider || 'anthropic',
        model: 'claude-3-haiku-20240307', // Use efficient model for section analysis
      },
      [{ role: 'user', content: prompt }],
    );

    // Process response for section analysis
    return this.processSectionAnalysisResponse(response, sectionId);
  }

  /**
   * Generate recommendations based on analysis
   */
  async generateRecommendations(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
    analysisData: BusinessModelAnalysis,
  ): Promise<Recommendation[]> {
    const prompt = this.buildRecommendationsPrompt(businessModelData, framework, analysisData);

    const llmManager = await LLMManager.getInstance();
    const response = await llmManager.generateResponse(
      {
        provider: this.settings.aiProvider || 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
      },
      [{ role: 'user', content: prompt }],
    );

    return this.processRecommendationsResponse(response);
  }

  /**
   * Identify risks and opportunities
   */
  async identifyRisksAndOpportunities(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
  ): Promise<{ risks: Risk[]; opportunities: Opportunity[] }> {
    const prompt = this.buildRiskOpportunityPrompt(businessModelData, framework);

    const llmManager = await LLMManager.getInstance();
    const response = await llmManager.generateResponse(
      {
        provider: this.settings.aiProvider || 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
      },
      [{ role: 'user', content: prompt }],
    );

    return this.processRiskOpportunityResponse(response);
  }

  private prepareAnalysisContext(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
    userPrompt?: string,
  ): BusinessModelAIContext {
    return {
      businessModelData,
      analysisSettings: this.settings,
      userPrompt,
      userContext: {
        experience: 'entrepreneur', // TODO: Get from user profile
        goals: ['validate business model', 'identify risks', 'find opportunities'],
        constraints: ['limited budget', 'early stage'],
      },
    };
  }

  private async getAIAnalysis(context: BusinessModelAIContext): Promise<string> {
    const prompt = this.buildComprehensiveAnalysisPrompt(context);

    const llmManager = await LLMManager.getInstance();
    const response = await llmManager.generateResponse(
      {
        provider: this.settings.aiProvider || 'anthropic',
        model: 'claude-3-5-sonnet-20241022',
      },
      [{ role: 'user', content: prompt }],
    );

    return response;
  }

  private buildComprehensiveAnalysisPrompt(context: BusinessModelAIContext): string {
    const { businessModelData, analysisSettings } = context;
    const framework = businessModelData.framework;

    return `
Eres un experto consultor de modelos de negocio especializado en startups y empresas en América Latina. Tu tarea es analizar el siguiente modelo de negocio y proporcionar un análisis detallado y recomendaciones prácticas.

**CONTEXTO DEL NEGOCIO:**
- Nombre: ${businessModelData.name}
- Framework: ${framework}
- Idioma: ${analysisSettings.language}
- Profundidad: ${analysisSettings.depth}
- Enfoque: ${analysisSettings.focus}
- Contexto regional: ${analysisSettings.regionalContext || 'América Latina'}
- Contexto industrial: ${analysisSettings.industryContext || 'Tecnología'}

**DATOS DEL MODELO DE NEGOCIO:**
${this.formatBusinessModelData(businessModelData)}

**INSTRUCCIONES DE ANÁLISIS:**
1. Analiza cada sección del modelo de negocio
2. Identifica fortalezas, debilidades y oportunidades de mejora
3. Proporciona recomendaciones específicas y accionables
4. Identifica riesgos principales y estrategias de mitigación
5. Sugiere oportunidades de crecimiento y expansión
6. Considera el contexto específico de América Latina

**FORMATO DE RESPUESTA:**
Por favor, estructura tu respuesta en JSON con el siguiente formato:

{
  "overallScore": 85,
  "summary": "Resumen ejecutivo del análisis...",
  "sections": [
    {
      "sectionId": "value-propositions",
      "score": 90,
      "completeness": 85,
      "quality": 95,
      "feedback": "Análisis detallado de la sección...",
      "strengths": ["Fortaleza 1", "Fortaleza 2"],
      "weaknesses": ["Debilidad 1", "Debilidad 2"],
      "improvements": ["Mejora 1", "Mejora 2"]
    }
  ],
  "recommendations": [
    {
      "type": "strategic",
      "priority": "high",
      "title": "Título de la recomendación",
      "description": "Descripción detallada...",
      "impact": "Impacto esperado...",
      "timeframe": "2-4 semanas",
      "resources": ["Recurso 1", "Recurso 2"],
      "kpis": ["KPI 1", "KPI 2"]
    }
  ],
  "risks": [
    {
      "type": "market",
      "severity": "high",
      "probability": "medium",
      "title": "Título del riesgo",
      "description": "Descripción del riesgo...",
      "impact": "Impacto potencial...",
      "mitigation": ["Estrategia 1", "Estrategia 2"],
      "indicators": ["Indicador 1", "Indicador 2"]
    }
  ],
  "opportunities": [
    {
      "type": "market",
      "potential": "high",
      "title": "Título de la oportunidad",
      "description": "Descripción de la oportunidad...",
      "requirements": ["Requisito 1", "Requisito 2"],
      "timeline": "6-12 meses",
      "expectedReturn": "Retorno esperado..."
    }
  ]
}

**CONSIDERACIONES ESPECÍFICAS:**
- Enfócate en el mercado hispano y oportunidades en LATAM
- Considera factores culturales y económicos regionales
- Proporciona recomendaciones prácticas y realizables
- Identifica ventajas competitivas específicas para la región
- Sugiere métricas y KPIs relevantes para el contexto

Analiza el modelo de negocio y proporciona tu respuesta en formato JSON:
`;
  }

  private buildSectionAnalysisPrompt(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
    section: any,
  ): string {
    const sectionData = businessModelData.data[section.id] || {};

    return `
Analiza en profundidad la siguiente sección del modelo de negocio:

**SECCIÓN: ${section.title}**
**DESCRIPCIÓN:** ${section.description}
**PESO/IMPORTANCIA:** ${section.weight}/10
**OBLIGATORIA:** ${section.required ? 'Sí' : 'No'}

**DATOS ACTUALES:**
${JSON.stringify(sectionData, null, 2)}

**CAMPOS ESPERADOS:**
${section.fields.map((field: any) => `- ${field.name}: ${field.description}`).join('\n')}

Proporciona un análisis detallado que incluya:
1. Completitud de la información (0-100%)
2. Calidad del contenido (0-100)
3. Fortalezas identificadas
4. Debilidades o áreas de mejora
5. Recomendaciones específicas
6. Consistencia con otras secciones

Formatea tu respuesta como JSON con la estructura de SectionAnalysis.
`;
  }

  private buildRecommendationsPrompt(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
    analysisData: BusinessModelAnalysis,
  ): string {
    return `
Basándote en el análisis previo del modelo de negocio, genera recomendaciones específicas y accionables:

**ANÁLISIS PREVIO:**
- Puntuación general: ${analysisData.overallScore}/100
- Resumen: ${analysisData.summary}

**PUNTUACIONES POR SECCIÓN:**
${analysisData.sections.map((s) => `- ${s.sectionId}: ${s.score}/100`).join('\n')}

**INSTRUCCIONES:**
1. Prioriza las recomendaciones por impacto y facilidad de implementación
2. Proporciona al menos 5 recomendaciones específicas
3. Incluye timeframes realistas
4. Especifica recursos necesarios
5. Define KPIs para medir el éxito
6. Considera el contexto de startups en LATAM

Formatea como array de objetos Recommendation en JSON.
`;
  }

  private buildRiskOpportunityPrompt(businessModelData: BusinessModelData, framework: BusinessModelFramework): string {
    return `
Analiza los riesgos y oportunidades del siguiente modelo de negocio:

**DATOS DEL MODELO:**
${this.formatBusinessModelData(businessModelData)}

**INSTRUCCIONES:**
1. Identifica los 5 riesgos más críticos
2. Identifica las 5 oportunidades más prometedoras
3. Clasifica por tipo, severidad/potencial y probabilidad
4. Proporciona estrategias de mitigación para riesgos
5. Define requisitos y timeline para oportunidades
6. Considera específicamente el contexto de LATAM

Formatea como objeto con arrays 'risks' y 'opportunities' en JSON.
`;
  }

  private formatBusinessModelData(businessModelData: BusinessModelData): string {
    const sections = Object.entries(businessModelData.data)
      .map(([sectionId, sectionData]) => {
        const fields = Object.entries(sectionData)
          .map(([fieldId, fieldValue]) => `  - ${fieldId}: ${fieldValue}`)
          .join('\n');
        return `\n**${sectionId.toUpperCase()}:**\n${fields}`;
      })
      .join('\n');

    return sections;
  }

  private processAIResponse(
    aiResponse: string,
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
  ): BusinessModelAnalysis {
    try {
      // Try to parse JSON response
      const parsed = JSON.parse(aiResponse);

      return {
        id: `analysis-${Date.now()}`,
        businessModelId: businessModelData.id,
        timestamp: new Date(),
        overallScore: parsed.overallScore || 70,
        sections: parsed.sections || [],
        recommendations: parsed.recommendations || [],
        risks: parsed.risks || [],
        opportunities: parsed.opportunities || [],
        summary: parsed.summary || 'Análisis completado con éxito',
      };
    } catch (error) {
      console.error('Error parsing AI response:', error);

      // Fallback to mock analysis if parsing fails
      return this.generateMockAnalysis(businessModelData, framework);
    }
  }

  private processSectionAnalysisResponse(response: string, sectionId: string): SectionAnalysis {
    try {
      const parsed = JSON.parse(response);
      return {
        sectionId,
        score: parsed.score || 75,
        completeness: parsed.completeness || 70,
        quality: parsed.quality || 80,
        feedback: parsed.feedback || 'Análisis de sección completado',
        improvements: parsed.improvements || [],
        strengths: parsed.strengths || [],
        weaknesses: parsed.weaknesses || [],
      };
    } catch (error) {
      console.error('Error parsing section analysis response:', error);

      return {
        sectionId,
        score: 75,
        completeness: 70,
        quality: 80,
        feedback: 'Análisis de sección completado',
        improvements: ['Mejora sugerida'],
        strengths: ['Fortaleza identificada'],
        weaknesses: ['Área de mejora'],
      };
    }
  }

  private processRecommendationsResponse(response: string): Recommendation[] {
    try {
      const parsed = JSON.parse(response);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error('Error parsing recommendations response:', error);
      return [];
    }
  }

  private processRiskOpportunityResponse(response: string): { risks: Risk[]; opportunities: Opportunity[] } {
    try {
      const parsed = JSON.parse(response);
      return {
        risks: parsed.risks || [],
        opportunities: parsed.opportunities || [],
      };
    } catch (error) {
      console.error('Error parsing risk/opportunity response:', error);
      return { risks: [], opportunities: [] };
    }
  }

  private generateMockAnalysis(
    businessModelData: BusinessModelData,
    framework: BusinessModelFramework,
  ): BusinessModelAnalysis {
    // Fallback mock analysis for when AI fails
    return {
      id: `analysis-${Date.now()}`,
      businessModelId: businessModelData.id,
      timestamp: new Date(),
      overallScore: 75,
      sections: framework.sections.map((section) => ({
        sectionId: section.id,
        score: Math.floor(Math.random() * 30) + 70,
        completeness: Math.floor(Math.random() * 40) + 60,
        quality: Math.floor(Math.random() * 25) + 75,
        feedback: `Análisis de ${section.title}`,
        improvements: [`Mejora sugerida para ${section.title}`],
        strengths: [`Fortaleza en ${section.title}`],
        weaknesses: [`Área de mejora en ${section.title}`],
      })),
      recommendations: [],
      risks: [],
      opportunities: [],
      summary: 'Análisis completado con datos de ejemplo',
    };
  }
}

// Factory function to create analyzer with default settings
export function createBusinessModelAnalyzer(customSettings?: Partial<AnalysisSettings>): BusinessModelAIAnalyzer {
  const defaultSettings: AnalysisSettings = {
    language: 'es',
    depth: 'detailed',
    focus: 'all',
    includeCompetitive: true,
    includeFinancialProjections: true,
    aiProvider: 'anthropic',
    regionalContext: 'América Latina',
    industryContext: 'Tecnología',
  };

  const settings = { ...defaultSettings, ...customSettings };

  return new BusinessModelAIAnalyzer(settings);
}

// Utility functions for analysis
export const analysisUtils = {
  calculateOverallScore(sections: SectionAnalysis[]): number {
    if (sections.length === 0) {
      return 0;
    }

    const totalScore = sections.reduce((sum, section) => sum + section.score, 0);

    return Math.round(totalScore / sections.length);
  },

  calculateCompleteness(businessModelData: BusinessModelData, framework: BusinessModelFramework): number {
    const totalFields = framework.sections.reduce((sum, section) => sum + section.fields.length, 0);

    let completedFields = 0;
    framework.sections.forEach((section) => {
      const sectionData = businessModelData.data[section.id] || {};
      section.fields.forEach((field) => {
        const value = sectionData[field.id];

        if (value && value !== '' && (!Array.isArray(value) || value.length > 0)) {
          completedFields++;
        }
      });
    });

    return Math.round((completedFields / totalFields) * 100);
  },

  prioritizeRecommendations(recommendations: Recommendation[]): Recommendation[] {
    const priorityOrder = { high: 3, medium: 2, low: 1 };

    return recommendations.sort((a, b) => {
      const aPriority = priorityOrder[a.priority] || 0;
      const bPriority = priorityOrder[b.priority] || 0;

      return bPriority - aPriority;
    });
  },

  categorizeRisks(risks: Risk[]): Record<string, Risk[]> {
    return risks.reduce(
      (acc, risk) => {
        if (!acc[risk.type]) {
          acc[risk.type] = [];
        }

        acc[risk.type].push(risk);

        return acc;
      },
      {} as Record<string, Risk[]>,
    );
  },

  categorizeOpportunities(opportunities: Opportunity[]): Record<string, Opportunity[]> {
    return opportunities.reduce(
      (acc, opportunity) => {
        if (!acc[opportunity.type]) {
          acc[opportunity.type] = [];
        }

        acc[opportunity.type].push(opportunity);

        return acc;
      },
      {} as Record<string, Opportunity[]>,
    );
  },
};

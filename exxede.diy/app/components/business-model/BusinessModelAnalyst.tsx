import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '~/lib/hooks/useLanguage';
import {
  businessModelCanvasFramework,
  leanCanvasFramework,
  valuePropositionCanvasFramework,
  frameworkTemplates,
} from '~/lib/business-model/frameworks';
import { BusinessModelCanvas } from './BusinessModelCanvas';
import { BusinessModelAnalysisPanel } from './BusinessModelAnalysisPanel';
import { BusinessModelTemplateSelector } from './BusinessModelTemplateSelector';
import { BusinessModelExportPanel } from './BusinessModelExportPanel';
import type {
  BusinessModelData,
  BusinessModelFramework,
  BusinessModelTemplate,
  BusinessModelAnalysis,
} from '~/lib/types/business-model';

interface BusinessModelAnalystProps {
  isOpen: boolean;
  onClose: () => void;
  initialTemplate?: BusinessModelTemplate;
  mode?: 'create' | 'edit' | 'analyze';
  businessModelId?: string;
}

export function BusinessModelAnalyst({
  isOpen,
  onClose,
  initialTemplate,
  mode = 'create',
  businessModelId,
}: BusinessModelAnalystProps) {
  const { t, language } = useLanguage();
  const [currentView, setCurrentView] = useState<'templates' | 'canvas' | 'analysis' | 'export'>('templates');
  const [selectedFramework, setSelectedFramework] = useState<BusinessModelFramework | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<BusinessModelTemplate | null>(initialTemplate || null);
  const [businessModelData, setBusinessModelData] = useState<BusinessModelData | null>(null);
  const [analysisData, setAnalysisData] = useState<BusinessModelAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize based on mode
  useEffect(() => {
    if (mode === 'create') {
      setCurrentView('templates');
    } else if (mode === 'edit' && businessModelId) {
      // Load existing business model
      loadBusinessModel(businessModelId);
      setCurrentView('canvas');
    } else if (mode === 'analyze' && businessModelId) {
      // Load existing business model for analysis
      loadBusinessModel(businessModelId);
      setCurrentView('analysis');
    }
  }, [mode, businessModelId]);

  const loadBusinessModel = async (id: string) => {
    try {
      /*
       * TODO: Implement actual loading from database
       * For now, create a mock business model
       */
      const mockBusinessModel: BusinessModelData = {
        id,
        name: 'Exxede Platform',
        framework: 'business-model-canvas',
        data: {},
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          version: '1.0.0',
          owner: 'current-user-id',
        },
      };
      setBusinessModelData(mockBusinessModel);
      setSelectedFramework(businessModelCanvasFramework);
    } catch (error) {
      console.error('Error loading business model:', error);
    }
  };

  const handleTemplateSelect = (template: BusinessModelTemplate) => {
    setSelectedTemplate(template);
    setSelectedFramework(template.framework);

    // Create new business model data from template
    const newBusinessModel: BusinessModelData = {
      id: `bm-${Date.now()}`,
      name: template.name,
      framework: template.framework.id,
      data: template.sampleData?.data || {},
      metadata: {
        createdAt: new Date(),
        updatedAt: new Date(),
        version: '1.0.0',
        owner: 'current-user-id',
      },
    };

    setBusinessModelData(newBusinessModel);
    setCurrentView('canvas');
  };

  const handleFrameworkSelect = (framework: BusinessModelFramework) => {
    setSelectedFramework(framework);

    // Create new business model data
    const newBusinessModel: BusinessModelData = {
      id: `bm-${Date.now()}`,
      name: `Nuevo ${framework.name}`,
      framework: framework.id,
      data: {},
      metadata: {
        createdAt: new Date(),
        updatedAt: new Date(),
        version: '1.0.0',
        owner: 'current-user-id',
      },
    };

    setBusinessModelData(newBusinessModel);
    setCurrentView('canvas');
  };

  const handleBusinessModelChange = (data: BusinessModelData) => {
    setBusinessModelData({
      ...data,
      metadata: {
        ...data.metadata,
        updatedAt: new Date(),
      },
    });
  };

  const handleAnalyze = async () => {
    if (!businessModelData || !selectedFramework) {
      return;
    }

    setIsAnalyzing(true);

    try {
      /*
       * TODO: Implement actual AI analysis
       * For now, create mock analysis
       */
      const mockAnalysis: BusinessModelAnalysis = {
        id: `analysis-${Date.now()}`,
        businessModelId: businessModelData.id,
        timestamp: new Date(),
        overallScore: 78,
        sections: selectedFramework.sections.map((section) => ({
          sectionId: section.id,
          score: Math.floor(Math.random() * 30) + 70,
          completeness: Math.floor(Math.random() * 40) + 60,
          quality: Math.floor(Math.random() * 25) + 75,
          feedback: `Análisis de la sección ${section.title}`,
          improvements: [`Mejora sugerida para ${section.title}`],
          strengths: [`Fortaleza identificada en ${section.title}`],
          weaknesses: [`Debilidad encontrada en ${section.title}`],
        })),
        recommendations: [
          {
            id: 'rec-1',
            type: 'strategic',
            priority: 'high',
            title: 'Definir mejor la propuesta de valor',
            description: 'La propuesta de valor necesita ser más específica y diferenciada',
            impact: 'Alto impacto en adquisición de clientes',
            timeframe: '2-4 semanas',
            resources: ['Equipo de marketing', 'Investigación de mercado'],
            kpis: ['Conversión', 'Retención', 'NPS'],
          },
        ],
        risks: [
          {
            id: 'risk-1',
            type: 'market',
            severity: 'medium',
            probability: 'medium',
            title: 'Competencia intensa',
            description: 'El mercado tiene muchos competidores establecidos',
            impact: 'Dificultad para diferenciarse y ganar cuota de mercado',
            mitigation: ['Enfoque en nicho específico', 'Innovación continua'],
            indicators: ['Pérdida de cuota de mercado', 'Reducción de precios'],
          },
        ],
        opportunities: [
          {
            id: 'opp-1',
            type: 'market',
            potential: 'high',
            title: 'Mercado hispano subatendido',
            description: 'Oportunidad en mercados de habla hispana',
            requirements: ['Localización', 'Equipo local'],
            timeline: '6-12 meses',
            expectedReturn: 'Crecimiento del 150% en ingresos',
          },
        ],
        summary: 'El modelo de negocio muestra un potencial sólido con algunas áreas de mejora clave.',
      };

      setAnalysisData(mockAnalysis);
      setCurrentView('analysis');
    } catch (error) {
      console.error('Error analyzing business model:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = async () => {
    if (!businessModelData) {
      return;
    }

    setIsSaving(true);

    try {
      // TODO: Implement actual save to database
      console.log('Saving business model:', businessModelData);

      // Simulate save delay
      await new Promise((resolve) => setTimeout(resolve, 1000));

      console.log('Business model saved successfully');
    } catch (error) {
      console.error('Error saving business model:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = () => {
    setCurrentView('export');
  };

  const getViewTitle = () => {
    switch (currentView) {
      case 'templates':
        return 'Seleccionar Template';
      case 'canvas':
        return selectedFramework?.name || 'Business Model Canvas';
      case 'analysis':
        return 'Análisis del Modelo de Negocio';
      case 'export':
        return 'Exportar Modelo de Negocio';
      default:
        return 'Business Model Analyst';
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-7xl h-full max-h-[95vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">{getViewTitle()}</h1>
            </div>

            {/* Navigation */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setCurrentView('templates')}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                  currentView === 'templates'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                Templates
              </button>
              <button
                onClick={() => setCurrentView('canvas')}
                disabled={!selectedFramework}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  currentView === 'canvas'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                Canvas
              </button>
              <button
                onClick={() => setCurrentView('analysis')}
                disabled={!businessModelData}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  currentView === 'analysis'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                Análisis
              </button>
              <button
                onClick={() => setCurrentView('export')}
                disabled={!businessModelData}
                className={`px-3 py-1 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                  currentView === 'export'
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                    : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                Exportar
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-3">
            {businessModelData && (
              <>
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                >
                  {isAnalyzing ? 'Analizando...' : 'Analizar con IA'}
                </button>
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                >
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            {currentView === 'templates' && (
              <motion.div
                key="templates"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full"
              >
                <BusinessModelTemplateSelector
                  onTemplateSelect={handleTemplateSelect}
                  onFrameworkSelect={handleFrameworkSelect}
                />
              </motion.div>
            )}

            {currentView === 'canvas' && selectedFramework && (
              <motion.div
                key="canvas"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="h-full"
              >
                <BusinessModelCanvas
                  framework={selectedFramework}
                  businessModelData={businessModelData}
                  onChange={handleBusinessModelChange}
                />
              </motion.div>
            )}

            {currentView === 'analysis' && (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="h-full"
              >
                <BusinessModelAnalysisPanel
                  businessModelData={businessModelData}
                  framework={selectedFramework}
                  analysisData={analysisData}
                  onAnalyze={handleAnalyze}
                  isAnalyzing={isAnalyzing}
                />
              </motion.div>
            )}

            {currentView === 'export' && (
              <motion.div
                key="export"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="h-full"
              >
                <BusinessModelExportPanel
                  businessModelData={businessModelData}
                  framework={selectedFramework}
                  analysisData={analysisData}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { createBusinessModelAnalyzer, analysisUtils } from '~/lib/business-model/ai-analyzer';
import type {
  BusinessModelData,
  BusinessModelFramework,
  BusinessModelAnalysis,
  SectionAnalysis,
  Recommendation,
  Risk,
  Opportunity,
} from '~/lib/types/business-model';

interface BusinessModelAnalysisPanelProps {
  businessModelData: BusinessModelData | null;
  framework: BusinessModelFramework | null;
  analysisData: BusinessModelAnalysis | null;
  onAnalyze: () => void;
  isAnalyzing: boolean;
}

const riskSeverityColors = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  low: 'bg-green-100 text-green-800 border-green-200',
};

const opportunityPotentialColors = {
  high: 'bg-green-100 text-green-800 border-green-200',
  medium: 'bg-blue-100 text-blue-800 border-blue-200',
  low: 'bg-gray-100 text-gray-800 border-gray-200',
};

const recommendationPriorityColors = {
  high: 'bg-red-100 text-red-800 border-red-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  low: 'bg-green-100 text-green-800 border-green-200',
};

export function BusinessModelAnalysisPanel({
  businessModelData,
  framework,
  analysisData,
  onAnalyze,
  isAnalyzing,
}: BusinessModelAnalysisPanelProps) {
  const { t, language } = useLanguage();
  const [activeTab, setActiveTab] = useState<'overview' | 'sections' | 'recommendations' | 'risks' | 'opportunities'>(
    'overview',
  );
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [expandedRecommendation, setExpandedRecommendation] = useState<string | null>(null);
  const [completeness, setCompleteness] = useState<number>(0);

  useEffect(() => {
    if (businessModelData && framework) {
      const completenessScore = analysisUtils.calculateCompleteness(businessModelData, framework);
      setCompleteness(completenessScore);
    }
  }, [businessModelData, framework]);

  const renderOverview = () => {
    if (!analysisData) {
      return (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Análisis con IA</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Obtén insights profundos sobre tu modelo de negocio usando inteligencia artificial.
          </p>
          <button
            onClick={onAnalyze}
            disabled={isAnalyzing || !businessModelData}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {isAnalyzing ? 'Analizando...' : 'Analizar con IA'}
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Overall Score */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Puntuación General</h3>
              <p className="text-gray-600 dark:text-gray-400">Evaluación integral de tu modelo de negocio</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">{analysisData.overallScore}/100</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{completeness}% completado</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Recomendaciones</span>
                <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                  {analysisData.recommendations.length}
                </span>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {analysisData.recommendations.filter((r) => r.priority === 'high').length} alta prioridad
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Riesgos</span>
                <span className="text-lg font-semibold text-red-600 dark:text-red-400">
                  {analysisData.risks.length}
                </span>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {analysisData.risks.filter((r) => r.severity === 'critical' || r.severity === 'high').length}{' '}
                críticos/altos
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Oportunidades</span>
                <span className="text-lg font-semibold text-purple-600 dark:text-purple-400">
                  {analysisData.opportunities.length}
                </span>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {analysisData.opportunities.filter((o) => o.potential === 'high').length} alto potencial
              </div>
            </div>
          </div>
        </div>

        {/* Summary */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Resumen Ejecutivo</h3>
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{analysisData.summary}</p>
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Acciones Rápidas</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => setActiveTab('recommendations')}
              className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">Ver Recomendaciones</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {analysisData.recommendations.length} sugerencias
                  </div>
                </div>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('risks')}
              className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-red-600 dark:text-red-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
                    />
                  </svg>
                </div>
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">Revisar Riesgos</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {analysisData.risks.length} identificados
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderSections = () => {
    if (!analysisData || !framework) {
      return null;
    }

    return (
      <div className="space-y-4">
        {analysisData.sections.map((section, index) => {
          const frameworkSection = framework.sections.find((s) => s.id === section.sectionId);
          const isExpanded = expandedSection === section.sectionId;

          return (
            <motion.div
              key={section.sectionId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              <div
                className="p-6 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                onClick={() => setExpandedSection(isExpanded ? null : section.sectionId)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        section.score >= 90 ? 'bg-green-500' : section.score >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                    ></div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        {frameworkSection?.title || section.sectionId}
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Completitud: {section.completeness}% • Calidad: {section.quality}%
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <div className="text-xl font-bold text-gray-900 dark:text-white">{section.score}/100</div>
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-400 transform transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 border-t border-gray-200 dark:border-gray-700">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        {/* Feedback */}
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Retroalimentación</h4>
                          <p className="text-gray-700 dark:text-gray-300 text-sm">{section.feedback}</p>
                        </div>

                        {/* Strengths */}
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Fortalezas</h4>
                          <ul className="space-y-2">
                            {section.strengths.map((strength, idx) => (
                              <li key={idx} className="flex items-start space-x-2">
                                <svg
                                  className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                <span className="text-sm text-gray-700 dark:text-gray-300">{strength}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Weaknesses */}
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Debilidades</h4>
                          <ul className="space-y-2">
                            {section.weaknesses.map((weakness, idx) => (
                              <li key={idx} className="flex items-start space-x-2">
                                <svg
                                  className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                  />
                                </svg>
                                <span className="text-sm text-gray-700 dark:text-gray-300">{weakness}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Improvements */}
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Mejoras Sugeridas</h4>
                          <ul className="space-y-2">
                            {section.improvements.map((improvement, idx) => (
                              <li key={idx} className="flex items-start space-x-2">
                                <svg
                                  className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M13 10V3L4 14h7v7l9-11h-7z"
                                  />
                                </svg>
                                <span className="text-sm text-gray-700 dark:text-gray-300">{improvement}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    );
  };

  const renderRecommendations = () => {
    if (!analysisData) {
      return null;
    }

    const prioritizedRecommendations = analysisUtils.prioritizeRecommendations(analysisData.recommendations);

    return (
      <div className="space-y-4">
        {prioritizedRecommendations.map((recommendation, index) => {
          const isExpanded = expandedRecommendation === recommendation.id;

          return (
            <motion.div
              key={recommendation.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden"
            >
              <div
                className="p-6 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                onClick={() => setExpandedRecommendation(isExpanded ? null : recommendation.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div
                      className={`px-2 py-1 rounded-full text-xs font-medium border ${
                        recommendationPriorityColors[recommendation.priority]
                      }`}
                    >
                      {recommendation.priority}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{recommendation.title}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{recommendation.description}</p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>📅 {recommendation.timeframe}</span>
                        <span>👥 {recommendation.resources.length} recursos</span>
                        <span>📊 {recommendation.kpis.length} KPIs</span>
                      </div>
                    </div>
                  </div>

                  <svg
                    className={`w-5 h-5 text-gray-400 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 border-t border-gray-200 dark:border-gray-700">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Impacto Esperado</h4>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{recommendation.impact}</p>
                        </div>

                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">Recursos Necesarios</h4>
                          <ul className="space-y-1">
                            {recommendation.resources.map((resource, idx) => (
                              <li key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                                • {resource}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <h4 className="font-medium text-gray-900 dark:text-white mb-3">KPIs de Seguimiento</h4>
                          <ul className="space-y-1">
                            {recommendation.kpis.map((kpi, idx) => (
                              <li key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                                📊 {kpi}
                              </li>
                            ))}
                          </ul>
                        </div>

                        {recommendation.dependencies && (
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white mb-3">Dependencias</h4>
                            <ul className="space-y-1">
                              {recommendation.dependencies.map((dep, idx) => (
                                <li key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                                  → {dep}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    );
  };

  const renderRisks = () => {
    if (!analysisData) {
      return null;
    }

    const categorizedRisks = analysisUtils.categorizeRisks(analysisData.risks);

    return (
      <div className="space-y-6">
        {Object.entries(categorizedRisks).map(([category, risks]) => (
          <div key={category} className="bg-white dark:bg-gray-800 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 capitalize">
              Riesgos de {category.replace('-', ' ')}
            </h3>
            <div className="space-y-4">
              {risks.map((risk, index) => (
                <div key={risk.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`px-2 py-1 rounded-full text-xs font-medium border ${
                          riskSeverityColors[risk.severity]
                        }`}
                      >
                        {risk.severity}
                      </div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{risk.title}</h4>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Probabilidad: {risk.probability}</div>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">{risk.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-gray-900 dark:text-white mb-2 text-sm">Impacto</h5>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{risk.impact}</p>
                    </div>

                    <div>
                      <h5 className="font-medium text-gray-900 dark:text-white mb-2 text-sm">Mitigación</h5>
                      <ul className="space-y-1">
                        {risk.mitigation.map((strategy, idx) => (
                          <li key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                            • {strategy}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderOpportunities = () => {
    if (!analysisData) {
      return null;
    }

    const categorizedOpportunities = analysisUtils.categorizeOpportunities(analysisData.opportunities);

    return (
      <div className="space-y-6">
        {Object.entries(categorizedOpportunities).map(([category, opportunities]) => (
          <div key={category} className="bg-white dark:bg-gray-800 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 capitalize">
              Oportunidades de {category.replace('-', ' ')}
            </h3>
            <div className="space-y-4">
              {opportunities.map((opportunity, index) => (
                <div key={opportunity.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`px-2 py-1 rounded-full text-xs font-medium border ${
                          opportunityPotentialColors[opportunity.potential]
                        }`}
                      >
                        {opportunity.potential}
                      </div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{opportunity.title}</h4>
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Timeline: {opportunity.timeline}</div>
                  </div>

                  <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">{opportunity.description}</p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-gray-900 dark:text-white mb-2 text-sm">Requisitos</h5>
                      <ul className="space-y-1">
                        {opportunity.requirements.map((req, idx) => (
                          <li key={idx} className="text-sm text-gray-700 dark:text-gray-300">
                            • {req}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <h5 className="font-medium text-gray-900 dark:text-white mb-2 text-sm">Retorno Esperado</h5>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{opportunity.expectedReturn}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'overview':
        return renderOverview();
      case 'sections':
        return renderSections();
      case 'recommendations':
        return renderRecommendations();
      case 'risks':
        return renderRisks();
      case 'opportunities':
        return renderOpportunities();
      default:
        return renderOverview();
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header with tabs */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Análisis del Modelo de Negocio</h2>
            <p className="text-gray-600 dark:text-gray-400">
              Insights y recomendaciones generadas con inteligencia artificial
            </p>
          </div>

          {analysisData && (
            <button
              onClick={onAnalyze}
              disabled={isAnalyzing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isAnalyzing ? 'Analizando...' : 'Reanalizar'}
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          {[
            { id: 'overview', label: 'Resumen', count: null },
            { id: 'sections', label: 'Secciones', count: analysisData?.sections.length },
            { id: 'recommendations', label: 'Recomendaciones', count: analysisData?.recommendations.length },
            { id: 'risks', label: 'Riesgos', count: analysisData?.risks.length },
            { id: 'opportunities', label: 'Oportunidades', count: analysisData?.opportunities.length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span className="bg-gray-200 dark:bg-gray-500 text-gray-700 dark:text-gray-300 px-2 py-0.5 rounded-full text-xs">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">{renderActiveTab()}</div>
    </div>
  );
}

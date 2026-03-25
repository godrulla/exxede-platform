import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type {
  BusinessModelData,
  BusinessModelFramework,
  BusinessModelAnalysis,
  BusinessModelExport,
} from '~/lib/types/business-model';

interface BusinessModelExportPanelProps {
  businessModelData: BusinessModelData | null;
  framework: BusinessModelFramework | null;
  analysisData: BusinessModelAnalysis | null;
}

const exportFormats = [
  {
    id: 'pdf',
    name: 'PDF',
    description: 'Documento profesional listo para presentaciones',
    icon: '📟',
    features: ['Diseño profesional', 'Gráficos incluidos', 'Listo para imprimir'],
  },
  {
    id: 'word',
    name: 'Word',
    description: 'Documento editable para colaboración',
    icon: '📄',
    features: ['Completamente editable', 'Comentarios y revisiones', 'Plantillas incluidas'],
  },
  {
    id: 'excel',
    name: 'Excel',
    description: 'Hoja de cálculo con métricas y proyecciones',
    icon: '📅',
    features: ['Fórmulas financieras', 'Gráficos automáticos', 'Tablas dinámicas'],
  },
  {
    id: 'json',
    name: 'JSON',
    description: 'Datos estructurados para desarrolladores',
    icon: '💻',
    features: ['Formato legible', 'Fácil importación', 'Compatible con APIs'],
  },
  {
    id: 'markdown',
    name: 'Markdown',
    description: 'Formato ligero para documentación',
    icon: '📝',
    features: ['Fácil de leer', 'Control de versiones', 'Compatible con Git'],
  },
];

const sectionOptions = [
  { id: 'value-propositions', name: 'Propuestas de Valor', priority: 'high' },
  { id: 'customer-segments', name: 'Segmentos de Clientes', priority: 'high' },
  { id: 'revenue-streams', name: 'Fuentes de Ingresos', priority: 'high' },
  { id: 'cost-structure', name: 'Estructura de Costos', priority: 'high' },
  { id: 'key-activities', name: 'Actividades Clave', priority: 'medium' },
  { id: 'key-resources', name: 'Recursos Clave', priority: 'medium' },
  { id: 'key-partnerships', name: 'Alianzas Clave', priority: 'medium' },
  { id: 'customer-relationships', name: 'Relaciones con Clientes', priority: 'medium' },
  { id: 'channels', name: 'Canales', priority: 'medium' },
];

export function BusinessModelExportPanel({
  businessModelData,
  framework,
  analysisData,
}: BusinessModelExportPanelProps) {
  const { t, language } = useLanguage();
  const [exportConfig, setExportConfig] = useState<BusinessModelExport>({
    format: 'pdf',
    sections: [],
    includeAnalysis: true,
    includeRecommendations: true,
    includeVisuals: true,
    language: 'es',
    branding: {
      companyName: businessModelData?.name || 'Mi Empresa',
      colors: {
        primary: '#007bff',
        secondary: '#6c757d',
      },
    },
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const handleFormatChange = (format: BusinessModelExport['format']) => {
    setExportConfig((prev) => ({ ...prev, format }));
  };

  const handleSectionToggle = (sectionId: string) => {
    setExportConfig((prev) => ({
      ...prev,
      sections: prev.sections.includes(sectionId)
        ? prev.sections.filter((id) => id !== sectionId)
        : [...prev.sections, sectionId],
    }));
  };

  const handleSelectAllSections = () => {
    const allSections = framework?.sections.map((s) => s.id) || [];
    setExportConfig((prev) => ({ ...prev, sections: allSections }));
  };

  const handleClearSections = () => {
    setExportConfig((prev) => ({ ...prev, sections: [] }));
  };

  const handleExport = async () => {
    if (!businessModelData || !framework) {
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      // Simulate export process
      const steps = [
        { message: 'Preparando datos...', progress: 20 },
        { message: 'Generando contenido...', progress: 40 },
        { message: 'Aplicando formato...', progress: 60 },
        { message: 'Creando documento...', progress: 80 },
        { message: 'Finalizando...', progress: 100 },
      ];

      for (const step of steps) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setExportProgress(step.progress);
      }

      // Create download link
      const exportData = {
        businessModel: businessModelData,
        framework,
        analysis: analysisData,
        config: exportConfig,
        timestamp: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json',
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${businessModelData.name}-export.${exportConfig.format === 'json' ? 'json' : 'txt'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      console.log('Export completed successfully');
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  if (!businessModelData || !framework) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No hay modelo para exportar</h3>
          <p className="text-gray-600 dark:text-gray-400">Crea un modelo de negocio primero para poder exportarlo.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Exportar Modelo de Negocio</h2>
          <p className="text-gray-600 dark:text-gray-400">Genera documentos profesionales de tu modelo de negocio</p>
        </div>

        {/* Export Format Selection */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Formato de Exportación</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {exportFormats.map((format) => (
              <motion.div
                key={format.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`cursor-pointer rounded-lg border-2 transition-all ${
                  exportConfig.format === format.id
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
                onClick={() => handleFormatChange(format.id as BusinessModelExport['format'])}
              >
                <div className="p-4">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="text-2xl">{format.icon}</div>
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-white">{format.name}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">{format.description}</p>
                    </div>
                  </div>
                  <ul className="space-y-1">
                    {format.features.map((feature, index) => (
                      <li key={index} className="flex items-center space-x-2">
                        <svg
                          className="w-4 h-4 text-green-500 flex-shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="text-sm text-gray-700 dark:text-gray-300">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Section Selection */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Secciones a Incluir</h3>
            <div className="flex space-x-2">
              <button
                onClick={handleSelectAllSections}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Seleccionar todo
              </button>
              <button
                onClick={handleClearSections}
                className="px-3 py-1 text-sm bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {framework.sections.map((section) => {
              const isSelected = exportConfig.sections.includes(section.id);
              const sectionData = businessModelData.data[section.id];
              const hasData = sectionData && Object.keys(sectionData).length > 0;

              return (
                <div
                  key={section.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  } ${!hasData ? 'opacity-50' : ''}`}
                  onClick={() => handleSectionToggle(section.id)}
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                        isSelected ? 'border-blue-500 bg-blue-500' : 'border-gray-300 dark:border-gray-600'
                      }`}
                    >
                      {isSelected && (
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900 dark:text-white text-sm">{section.title}</h4>
                        {hasData ? (
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        ) : (
                          <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                        )}
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400">{hasData ? 'Con datos' : 'Sin datos'}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Export Options */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Opciones de Exportación</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="include-analysis"
                  checked={exportConfig.includeAnalysis}
                  onChange={(e) => setExportConfig((prev) => ({ ...prev, includeAnalysis: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="include-analysis" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Incluir análisis con IA
                </label>
                {analysisData && <span className="text-xs text-green-600 dark:text-green-400">(✓ Disponible)</span>}
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="include-recommendations"
                  checked={exportConfig.includeRecommendations}
                  onChange={(e) => setExportConfig((prev) => ({ ...prev, includeRecommendations: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor="include-recommendations"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Incluir recomendaciones
                </label>
                {analysisData?.recommendations && (
                  <span className="text-xs text-green-600 dark:text-green-400">
                    ({analysisData.recommendations.length} disponibles)
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="include-visuals"
                  checked={exportConfig.includeVisuals}
                  onChange={(e) => setExportConfig((prev) => ({ ...prev, includeVisuals: e.target.checked }))}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="include-visuals" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Incluir gráficos y visualizaciones
                </label>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Idioma del documento
                </label>
                <select
                  value={exportConfig.language}
                  onChange={(e) => setExportConfig((prev) => ({ ...prev, language: e.target.value as 'es' | 'en' }))}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nombre de la empresa
                </label>
                <input
                  type="text"
                  value={exportConfig.branding?.companyName || ''}
                  onChange={(e) =>
                    setExportConfig((prev) => ({
                      ...prev,
                      branding: { ...prev.branding, companyName: e.target.value },
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="Nombre de tu empresa"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Export Button */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {exportConfig.sections.length} secciones seleccionadas
          </div>

          <button
            onClick={handleExport}
            disabled={isExporting || exportConfig.sections.length === 0}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium flex items-center space-x-2"
          >
            {isExporting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Exportando...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span>Exportar {exportFormats.find((f) => f.id === exportConfig.format)?.name}</span>
              </>
            )}
          </button>
        </div>

        {/* Progress Bar */}
        {isExporting && (
          <div className="mt-4">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${exportProgress}%` }}
              ></div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{exportProgress}% completado</p>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  TestTube,
  CheckCircle,
  XCircle,
  Clock,
  Target,
  BarChart3,
  Settings,
  Search,
  Filter,
  Bug,
  Eye,
  EyeOff,
  FileText,
  Zap,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { useTesting } from '~/lib/hooks/useTesting';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type { TestSuite, TestCase } from '~/lib/testing/TestManager';

interface TestPanelProps {
  isVisible?: boolean;
  onToggle?: () => void;
  className?: string;
}

export function TestPanel({ isVisible = true, onToggle, className = '' }: TestPanelProps) {
  const { language } = useLanguage();
  const testing = useTesting();
  const [activeTab, setActiveTab] = useState<'tests' | 'coverage' | 'history' | 'config'>('tests');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSuite, setSelectedSuite] = useState<string | null>(null);
  const [showPassedTests, setShowPassedTests] = useState(true);
  const [showFailedTests, setShowFailedTests] = useState(true);

  if (!isVisible) {
    return null;
  }

  const filteredSuites = testing.discoveredTests.filter(suite =>
    searchTerm === '' || 
    suite.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    suite.filePath.toLowerCase().includes(searchTerm.toLowerCase()) ||
    suite.tests.some(test => test.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getStatusIcon = (status: TestCase['status']) => {
    switch (status) {
      case 'passed': return <CheckCircle size={14} className="text-green-500" />;
      case 'failed': return <XCircle size={14} className="text-red-500" />;
      case 'running': return <div className="w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />;
      case 'skipped': return <Clock size={14} className="text-yellow-500" />;
      default: return <Clock size={14} className="text-gray-400" />;
    }
  };

  const getStatusColor = (status: TestCase['status']) => {
    switch (status) {
      case 'passed': return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'failed': return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'running': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      case 'skipped': return 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20';
      default: return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={`bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 ${className}`}
    >
      {/* Test Panel Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <TestTube size={16} className="text-green-600 dark:text-green-400" />
          <h3 className="font-medium text-gray-900 dark:text-white">
            {language === 'es' ? 'Panel de Pruebas' : 'Test Panel'}
          </h3>
          {testing.isRunning && (
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
          )}
          {testing.stats.totalTests > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {testing.stats.totalTests} {language === 'es' ? 'pruebas' : 'tests'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Test Controls */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => testing.actions.runAllTests()}
              disabled={testing.isRunning}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-green-600"
              title={language === 'es' ? 'Ejecutar todas las pruebas' : 'Run all tests'}
            >
              <Play size={14} />
            </button>

            <button
              onClick={() => testing.actions.discoverTests()}
              disabled={testing.isDiscovering}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed text-blue-600"
              title={language === 'es' ? 'Refrescar pruebas' : 'Refresh tests'}
            >
              <RotateCcw size={14} />
            </button>

            <button
              onClick={testing.watchMode ? testing.actions.disableWatchMode : testing.actions.enableWatchMode}
              className={`p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors ${
                testing.watchMode ? 'text-yellow-600' : 'text-gray-600'
              }`}
              title={language === 'es' 
                ? (testing.watchMode ? 'Desactivar modo observación' : 'Activar modo observación')
                : (testing.watchMode ? 'Disable watch mode' : 'Enable watch mode')
              }
            >
              <Eye size={14} />
            </button>
          </div>

          {onToggle && (
            <button
              onClick={onToggle}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400"
              title={language === 'es' ? 'Cerrar panel' : 'Close panel'}
            >
              <XCircle size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Test Stats */}
      {testing.stats.lastRunStats && (
        <div className="px-3 py-2 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-4">
              <span className="text-green-600">
                {testing.stats.lastRunStats.passed} {language === 'es' ? 'exitosas' : 'passed'}
              </span>
              <span className="text-red-600">
                {testing.stats.lastRunStats.failed} {language === 'es' ? 'fallidas' : 'failed'}
              </span>
              <span className="text-yellow-600">
                {testing.stats.lastRunStats.skipped} {language === 'es' ? 'omitidas' : 'skipped'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-gray-600 dark:text-gray-400">
                {testing.stats.lastRunStats.passRate.toFixed(1)}% {language === 'es' ? 'éxito' : 'pass rate'}
              </span>
              <span className="text-gray-600 dark:text-gray-400">
                {testing.stats.lastRunStats.duration}ms
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Test Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        {[
          { id: 'tests', label: language === 'es' ? 'Pruebas' : 'Tests', icon: TestTube },
          { id: 'coverage', label: language === 'es' ? 'Cobertura' : 'Coverage', icon: Target },
          { id: 'history', label: language === 'es' ? 'Historial' : 'History', icon: BarChart3 },
          { id: 'config', label: language === 'es' ? 'Config' : 'Config', icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white dark:bg-gray-900 text-green-600 dark:text-green-400 border-b-2 border-green-600'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <tab.icon size={14} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="h-64 overflow-y-auto">
        {activeTab === 'tests' && (
          <div className="p-3">
            {/* Search and Filters */}
            <div className="mb-3 space-y-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={language === 'es' ? 'Buscar pruebas...' : 'Search tests...'}
                  className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              <div className="flex items-center gap-2 text-xs">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={showPassedTests}
                    onChange={(e) => setShowPassedTests(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-green-600">{language === 'es' ? 'Exitosas' : 'Passed'}</span>
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={showFailedTests}
                    onChange={(e) => setShowFailedTests(e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-red-600">{language === 'es' ? 'Fallidas' : 'Failed'}</span>
                </label>
              </div>
            </div>

            {/* Test Suites */}
            {filteredSuites.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <TestTube size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {testing.isDiscovering 
                    ? (language === 'es' ? 'Descubriendo pruebas...' : 'Discovering tests...')
                    : (language === 'es' ? 'No se encontraron pruebas' : 'No tests found')
                  }
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredSuites.map((suite) => (
                  <div key={suite.id} className="border border-gray-200 dark:border-gray-600 rounded">
                    {/* Suite Header */}
                    <button
                      onClick={() => setSelectedSuite(selectedSuite === suite.id ? null : suite.id)}
                      className="w-full p-2 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText size={14} className="text-gray-500" />
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {suite.name}
                          </span>
                          <span className={`px-2 py-1 text-xs rounded ${getStatusColor(suite.status)}`}>
                            {suite.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">
                            {suite.tests.length} {language === 'es' ? 'pruebas' : 'tests'}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              testing.actions.runTestSuite(suite.id);
                            }}
                            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-green-600"
                            title={language === 'es' ? 'Ejecutar suite' : 'Run suite'}
                          >
                            <Play size={12} />
                          </button>
                        </div>
                      </div>
                    </button>

                    {/* Suite Tests */}
                    <AnimatePresence>
                      {selectedSuite === suite.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-200 dark:border-gray-600"
                        >
                          {suite.tests
                            .filter(test => 
                              (test.status === 'passed' && showPassedTests) ||
                              (test.status === 'failed' && showFailedTests) ||
                              (test.status !== 'passed' && test.status !== 'failed')
                            )
                            .map((test) => (
                            <div key={test.id} className="flex items-center justify-between p-2 border-b border-gray-100 dark:border-gray-700 last:border-b-0">
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                {getStatusIcon(test.status)}
                                <span className="text-sm text-gray-900 dark:text-white truncate">
                                  {test.name}
                                </span>
                                {test.tags && test.tags.length > 0 && (
                                  <div className="flex gap-1">
                                    {test.tags.slice(0, 2).map(tag => (
                                      <span key={tag} className="px-1 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                                        {tag}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {test.duration && (
                                  <span className="text-xs text-gray-500">
                                    {test.duration}ms
                                  </span>
                                )}
                                <button
                                  onClick={() => testing.actions.debugTest(test.id)}
                                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-blue-600"
                                  title={language === 'es' ? 'Depurar prueba' : 'Debug test'}
                                >
                                  <Bug size={12} />
                                </button>
                                <button
                                  onClick={() => testing.actions.runSingleTest(test.id)}
                                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-green-600"
                                  title={language === 'es' ? 'Ejecutar prueba' : 'Run test'}
                                >
                                  <Play size={12} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'coverage' && (
          <div className="p-3">
            {testing.stats.coverageStats ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: language === 'es' ? 'Declaraciones' : 'Statements', value: testing.stats.coverageStats.statements },
                    { label: language === 'es' ? 'Ramas' : 'Branches', value: testing.stats.coverageStats.branches },
                    { label: language === 'es' ? 'Funciones' : 'Functions', value: testing.stats.coverageStats.functions },
                    { label: language === 'es' ? 'Líneas' : 'Lines', value: testing.stats.coverageStats.lines },
                  ].map((metric) => (
                    <div key={metric.label} className="p-3 bg-gray-50 dark:bg-gray-800 rounded">
                      <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                        {metric.label}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${metric.value}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-green-600">
                          {metric.value.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-center">
                  <button
                    onClick={() => testing.actions.generateCoverage()}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm"
                  >
                    {language === 'es' ? 'Actualizar cobertura' : 'Update coverage'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <Target size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm mb-4">
                  {language === 'es' ? 'No hay datos de cobertura disponibles' : 'No coverage data available'}
                </p>
                <button
                  onClick={() => testing.actions.generateCoverage()}
                  className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors text-sm"
                >
                  {language === 'es' ? 'Generar reporte' : 'Generate report'}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="p-3">
            {testing.testHistory.length === 0 ? (
              <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                <BarChart3 size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {language === 'es' ? 'No hay historial de ejecuciones' : 'No test run history'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {testing.testHistory.slice(0, 10).map((run) => (
                  <div key={run.id} className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Activity size={14} className="text-gray-500" />
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {run.timestamp.toLocaleTimeString()}
                        </span>
                        <span className={`px-2 py-1 text-xs rounded ${
                          run.status === 'completed' ? 'text-green-600 bg-green-50 dark:bg-green-900/20' :
                          run.status === 'failed' ? 'text-red-600 bg-red-50 dark:bg-red-900/20' :
                          'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20'
                        }`}>
                          {run.status}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500">
                        {run.passedTests}/{run.totalTests} • {run.duration}ms
                      </div>
                    </div>
                  </div>
                ))}
                
                {testing.testHistory.length > 0 && (
                  <button
                    onClick={() => testing.actions.clearHistory()}
                    className="w-full mt-2 py-2 text-xs text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                  >
                    {language === 'es' ? 'Limpiar historial' : 'Clear history'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'config' && (
          <div className="p-3 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Tiempo de espera (ms)' : 'Timeout (ms)'}
              </label>
              <input
                type="number"
                value={testing.configuration.timeout}
                onChange={(e) => testing.actions.updateConfiguration({ timeout: parseInt(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={testing.configuration.verbose}
                  onChange={(e) => testing.actions.updateConfiguration({ verbose: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-900 dark:text-white">
                  {language === 'es' ? 'Salida detallada' : 'Verbose output'}
                </span>
              </label>
            </div>

            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={testing.configuration.parallel}
                  onChange={(e) => testing.actions.updateConfiguration({ parallel: e.target.checked })}
                  className="rounded"
                />
                <span className="text-sm text-gray-900 dark:text-white">
                  {language === 'es' ? 'Ejecución paralela' : 'Parallel execution'}
                </span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Umbral de cobertura (%)' : 'Coverage threshold (%)'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(testing.configuration.coverageThreshold).map(([key, value]) => (
                  <div key={key}>
                    <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1 capitalize">
                      {key}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={value}
                      onChange={(e) => testing.actions.updateConfiguration({
                        coverageThreshold: {
                          ...testing.configuration.coverageThreshold,
                          [key]: parseInt(e.target.value)
                        }
                      })}
                      className="w-full px-2 py-1 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded focus:ring-1 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
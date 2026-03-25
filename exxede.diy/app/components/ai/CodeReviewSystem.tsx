import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Code, 
  FileText, 
  Zap, 
  Star,
  Clock,
  Shield,
  Target,
  TrendingUp,
  Eye,
  RefreshCw,
  Download,
  Filter,
  Search,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface CodeReviewIssue {
  id: string;
  type: 'error' | 'warning' | 'suggestion' | 'info';
  category: 'security' | 'performance' | 'maintainability' | 'style' | 'best-practices';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  file: string;
  line: number;
  column?: number;
  code?: string;
  suggestion?: string;
  references?: string[];
  confidence: number;
}

interface CodeReviewResult {
  id: string;
  timestamp: Date;
  files: string[];
  issues: CodeReviewIssue[];
  summary: {
    totalIssues: number;
    criticalIssues: number;
    securityIssues: number;
    performanceIssues: number;
    maintainabilityScore: number;
    codeQualityScore: number;
    estimatedFixTime: number;
  };
  recommendations: string[];
}

interface CodeReviewSystemProps {
  className?: string;
  onReviewComplete?: (result: CodeReviewResult) => void;
  autoReview?: boolean;
  files?: string[];
}

export function CodeReviewSystem({ 
  className = '',
  onReviewComplete,
  autoReview = false,
  files = []
}: CodeReviewSystemProps) {
  const { t } = useLanguage();
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<CodeReviewResult | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIssues, setExpandedIssues] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (autoReview && files.length > 0) {
      performCodeReview();
    }
  }, [autoReview, files]);

  const performCodeReview = async () => {
    setIsReviewing(true);
    
    try {
      // Simulate intelligent code review using AI
      const mockReviewResult: CodeReviewResult = {
        id: `review-${Date.now()}`,
        timestamp: new Date(),
        files: files,
        issues: generateMockIssues(),
        summary: {
          totalIssues: 12,
          criticalIssues: 2,
          securityIssues: 3,
          performanceIssues: 4,
          maintainabilityScore: 78,
          codeQualityScore: 82,
          estimatedFixTime: 45 // minutes
        },
        recommendations: [
          'Implementar validación de entrada en todas las rutas de API',
          'Añadir manejo de errores más robusto en funciones async',
          'Optimizar consultas de base de datos para mejorar rendimiento',
          'Agregar pruebas unitarias para componentes críticos'
        ]
      };

      // Simulate AI processing delay
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      setReviewResult(mockReviewResult);
      onReviewComplete?.(mockReviewResult);
    } catch (error) {
      console.error('Code review failed:', error);
    } finally {
      setIsReviewing(false);
    }
  };

  const generateMockIssues = (): CodeReviewIssue[] => {
    return [
      {
        id: 'sec-001',
        type: 'error',
        category: 'security',
        severity: 'critical',
        title: 'Vulnerabilidad de Inyección SQL',
        description: 'Consulta SQL sin parametrizar detectada. Esto puede permitir ataques de inyección SQL.',
        file: 'api/users.ts',
        line: 45,
        column: 12,
        code: 'const query = `SELECT * FROM users WHERE id = ${userId}`;',
        suggestion: 'const query = `SELECT * FROM users WHERE id = $1`; // Usar parámetros',
        references: ['https://owasp.org/www-community/attacks/SQL_Injection'],
        confidence: 95
      },
      {
        id: 'perf-001',
        type: 'warning',
        category: 'performance',
        severity: 'high',
        title: 'Consulta N+1 Detectada',
        description: 'Múltiples consultas de base de datos en un bucle pueden causar problemas de rendimiento.',
        file: 'components/UserList.tsx',
        line: 78,
        code: 'users.map(user => getUserDetails(user.id))',
        suggestion: 'Usar una sola consulta con JOIN para obtener todos los detalles',
        confidence: 88
      },
      {
        id: 'maint-001',
        type: 'suggestion',
        category: 'maintainability',
        severity: 'medium',
        title: 'Función Demasiado Compleja',
        description: 'La función tiene alta complejidad ciclomática (>15). Considere dividirla en funciones más pequeñas.',
        file: 'lib/dataProcessor.ts',
        line: 123,
        confidence: 82
      },
      {
        id: 'style-001',
        type: 'info',
        category: 'style',
        severity: 'low',
        title: 'Inconsistencia en Nomenclatura',
        description: 'Uso inconsistente de camelCase vs snake_case para nombres de variables.',
        file: 'utils/helpers.ts',
        line: 67,
        confidence: 90
      }
    ];
  };

  const filteredIssues = reviewResult?.issues.filter(issue => {
    const matchesCategory = selectedCategory === 'all' || issue.category === selectedCategory;
    const matchesSeverity = selectedSeverity === 'all' || issue.severity === selectedSeverity;
    const matchesSearch = searchQuery === '' || 
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesCategory && matchesSeverity && matchesSearch;
  }) || [];

  const getIssueIcon = (type: string) => {
    switch (type) {
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'suggestion': return <Target className="w-4 h-4 text-blue-500" />;
      case 'info': return <Eye className="w-4 h-4 text-gray-500" />;
      default: return <Code className="w-4 h-4" />;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'security': return <Shield className="w-4 h-4" />;
      case 'performance': return <Zap className="w-4 h-4" />;
      case 'maintainability': return <FileText className="w-4 h-4" />;
      case 'style': return <Star className="w-4 h-4" />;
      case 'best-practices': return <TrendingUp className="w-4 h-4" />;
      default: return <Code className="w-4 h-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const toggleIssueExpansion = (issueId: string) => {
    const newExpanded = new Set(expandedIssues);
    if (newExpanded.has(issueId)) {
      newExpanded.delete(issueId);
    } else {
      newExpanded.add(issueId);
    }
    setExpandedIssues(newExpanded);
  };

  return (
    <div className={`bg-[var(--theme-background)] border border-[var(--theme-border)] rounded-lg shadow-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--theme-border)]">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[var(--theme-accent)] rounded-lg">
            <Shield className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--theme-foreground)]">
              Sistema de Revisión de Código
            </h2>
            <p className="text-sm text-[var(--theme-mutedForeground)]">
              Análisis inteligente de calidad y seguridad
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={performCodeReview}
            disabled={isReviewing}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--theme-accent)] text-white rounded-lg hover:bg-[var(--theme-accent)]/90 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isReviewing ? 'animate-spin' : ''}`} />
            {isReviewing ? 'Revisando...' : 'Revisar Código'}
          </button>
        </div>
      </div>

      {/* Loading State */}
      {isReviewing && (
        <div className="p-8 text-center">
          <div className="inline-flex items-center gap-3 text-[var(--theme-mutedForeground)]">
            <RefreshCw className="w-5 h-5 animate-spin" />
            <span>Analizando código con IA...</span>
          </div>
          <div className="mt-4 space-y-2">
            <div className="text-sm text-[var(--theme-mutedForeground)]">
              • Verificando vulnerabilidades de seguridad
            </div>
            <div className="text-sm text-[var(--theme-mutedForeground)]">
              • Analizando rendimiento y optimizaciones
            </div>
            <div className="text-sm text-[var(--theme-mutedForeground)]">
              • Evaluando mantenibilidad del código
            </div>
          </div>
        </div>
      )}

      {/* Review Results */}
      {reviewResult && !isReviewing && (
        <div className="p-4 space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Code className="w-4 h-4 text-[var(--theme-accent)]" />
                <span className="text-sm font-medium text-[var(--theme-foreground)]">
                  Problemas Totales
                </span>
              </div>
              <div className="text-2xl font-bold text-[var(--theme-foreground)]">
                {reviewResult.summary.totalIssues}
              </div>
            </div>

            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-red-500" />
                <span className="text-sm font-medium text-[var(--theme-foreground)]">
                  Seguridad
                </span>
              </div>
              <div className="text-2xl font-bold text-red-600">
                {reviewResult.summary.securityIssues}
              </div>
            </div>

            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm font-medium text-[var(--theme-foreground)]">
                  Calidad
                </span>
              </div>
              <div className="text-2xl font-bold text-green-600">
                {reviewResult.summary.codeQualityScore}%
              </div>
            </div>

            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-blue-500" />
                <span className="text-sm font-medium text-[var(--theme-foreground)]">
                  Tiempo Estimado
                </span>
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {reviewResult.summary.estimatedFixTime}m
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[var(--theme-mutedForeground)]" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg text-sm"
              >
                <option value="all">Todas las categorías</option>
                <option value="security">Seguridad</option>
                <option value="performance">Rendimiento</option>
                <option value="maintainability">Mantenibilidad</option>
                <option value="style">Estilo</option>
                <option value="best-practices">Mejores Prácticas</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="px-3 py-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg text-sm"
              >
                <option value="all">Todas las severidades</option>
                <option value="critical">Crítico</option>
                <option value="high">Alto</option>
                <option value="medium">Medio</option>
                <option value="low">Bajo</option>
              </select>
            </div>

            <div className="flex items-center gap-2 flex-1">
              <Search className="w-4 h-4 text-[var(--theme-mutedForeground)]" />
              <input
                type="text"
                placeholder="Buscar problemas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 px-3 py-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg text-sm"
              />
            </div>
          </div>

          {/* Issues List */}
          <div className="space-y-3">
            <h3 className="text-lg font-medium text-[var(--theme-foreground)]">
              Problemas Encontrados ({filteredIssues.length})
            </h3>
            
            {filteredIssues.map((issue) => (
              <motion.div
                key={issue.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4"
              >
                <div className="flex items-start gap-3">
                  {getIssueIcon(issue.type)}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h4 className="font-medium text-[var(--theme-foreground)]">
                        {issue.title}
                      </h4>
                      <span className={`px-2 py-1 text-xs rounded-full border ${getSeverityColor(issue.severity)}`}>
                        {issue.severity}
                      </span>
                      <div className="flex items-center gap-1 text-xs text-[var(--theme-mutedForeground)]">
                        {getCategoryIcon(issue.category)}
                        {issue.category}
                      </div>
                    </div>
                    
                    <p className="text-sm text-[var(--theme-mutedForeground)] mb-2">
                      {issue.description}
                    </p>
                    
                    <div className="flex items-center gap-4 text-xs text-[var(--theme-mutedForeground)]">
                      <span>{issue.file}:{issue.line}</span>
                      <span>Confianza: {issue.confidence}%</span>
                    </div>
                    
                    {(issue.code || issue.suggestion) && (
                      <button
                        onClick={() => toggleIssueExpansion(issue.id)}
                        className="flex items-center gap-1 mt-2 text-xs text-[var(--theme-accent)] hover:underline"
                      >
                        {expandedIssues.has(issue.id) ? (
                          <>
                            <ChevronUp className="w-3 h-3" />
                            Ocultar detalles
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-3 h-3" />
                            Ver detalles
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
                
                <AnimatePresence>
                  {expandedIssues.has(issue.id) && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4 pt-4 border-t border-[var(--theme-border)]"
                    >
                      {issue.code && (
                        <div className="mb-3">
                          <h5 className="text-sm font-medium text-[var(--theme-foreground)] mb-1">
                            Código problemático:
                          </h5>
                          <pre className="bg-[var(--theme-muted)] p-2 rounded text-xs overflow-x-auto">
                            <code>{issue.code}</code>
                          </pre>
                        </div>
                      )}
                      
                      {issue.suggestion && (
                        <div className="mb-3">
                          <h5 className="text-sm font-medium text-[var(--theme-foreground)] mb-1">
                            Sugerencia:
                          </h5>
                          <pre className="bg-green-50 dark:bg-green-900/20 p-2 rounded text-xs overflow-x-auto">
                            <code>{issue.suggestion}</code>
                          </pre>
                        </div>
                      )}
                      
                      {issue.references && (
                        <div>
                          <h5 className="text-sm font-medium text-[var(--theme-foreground)] mb-1">
                            Referencias:
                          </h5>
                          <ul className="space-y-1">
                            {issue.references.map((ref, index) => (
                              <li key={index}>
                                <a
                                  href={ref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-[var(--theme-accent)] hover:underline"
                                >
                                  {ref}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>

          {/* Recommendations */}
          {reviewResult.recommendations.length > 0 && (
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-3">
                Recomendaciones
              </h3>
              <ul className="space-y-2">
                {reviewResult.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                    <span className="text-sm text-[var(--theme-mutedForeground)]">
                      {rec}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
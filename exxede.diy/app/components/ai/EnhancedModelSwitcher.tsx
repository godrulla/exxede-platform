import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Zap, 
  Brain, 
  Shield, 
  Clock, 
  DollarSign, 
  Activity, 
  CheckCircle, 
  AlertCircle,
  XCircle,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Minus,
  Settings,
  Eye,
  EyeOff,
  Info,
  Star,
  Cpu,
  Network,
  BarChart3
} from 'lucide-react';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface ProviderHealth {
  provider: string;
  healthy: boolean;
  lastCheck: Date;
  avgResponseTime: number;
  errorRate: number;
  uptime: number;
}

interface ProviderCapabilities {
  maxContextLength: number;
  supportsCodeGeneration: boolean;
  supportsImageAnalysis: boolean;
  supportsJsonMode: boolean;
  supportsFunctionCalling: boolean;
  costPerToken: number;
  speedRating: number;
  qualityRating: number;
}

interface Provider {
  id: string;
  name: string;
  displayName: string;
  model: string;
  description: string;
  capabilities: ProviderCapabilities;
  health: ProviderHealth;
  priority: number;
  recommendedFor: string[];
  pricing: {
    inputCost: number;
    outputCost: number;
    currency: string;
  };
}

interface IntelligentRoutingInfo {
  enabled: boolean;
  currentRequestType: string;
  confidence: number;
  suggestedProvider: string;
  reasoning: string;
  fallbackChain: string[];
}

interface EnhancedModelSwitcherProps {
  currentProvider: string;
  onProviderChange: (provider: string) => void;
  intelligentRouting?: IntelligentRoutingInfo;
  className?: string;
}

export function EnhancedModelSwitcher({
  currentProvider,
  onProviderChange,
  intelligentRouting,
  className = ''
}: EnhancedModelSwitcherProps) {
  const { t } = useLanguage();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>(currentProvider);
  const [isLoading, setIsLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'priority' | 'speed' | 'quality' | 'cost'>('priority');

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    setIsLoading(true);
    
    // Mock provider data - in real implementation, this would come from the API
    const mockProviders: Provider[] = [
      {
        id: 'anthropic',
        name: 'anthropic',
        displayName: 'Claude (Anthropic)',
        model: 'claude-3-5-sonnet-20241022',
        description: 'Modelo avanzado de Anthropic, excelente para razonamiento complejo y análisis de código',
        capabilities: {
          maxContextLength: 200000,
          supportsCodeGeneration: true,
          supportsImageAnalysis: true,
          supportsJsonMode: true,
          supportsFunctionCalling: true,
          costPerToken: 0.003,
          speedRating: 7,
          qualityRating: 10
        },
        health: {
          provider: 'anthropic',
          healthy: true,
          lastCheck: new Date(),
          avgResponseTime: 2500,
          errorRate: 0.5,
          uptime: 99.9
        },
        priority: 1,
        recommendedFor: ['Análisis complejo', 'Revisión de código', 'Arquitectura', 'Explicaciones detalladas'],
        pricing: {
          inputCost: 3.0,
          outputCost: 15.0,
          currency: 'USD per 1M tokens'
        }
      },
      {
        id: 'deepseek',
        name: 'deepseek',
        displayName: 'DeepSeek',
        model: 'deepseek-chat',
        description: 'Especializado en generación de código, muy eficiente y económico',
        capabilities: {
          maxContextLength: 64000,
          supportsCodeGeneration: true,
          supportsImageAnalysis: false,
          supportsJsonMode: true,
          supportsFunctionCalling: false,
          costPerToken: 0.0002,
          speedRating: 8,
          qualityRating: 8
        },
        health: {
          provider: 'deepseek',
          healthy: true,
          lastCheck: new Date(),
          avgResponseTime: 1800,
          errorRate: 1.2,
          uptime: 98.5
        },
        priority: 3,
        recommendedFor: ['Generación de código', 'Programación', 'Soluciones rápidas'],
        pricing: {
          inputCost: 0.14,
          outputCost: 0.28,
          currency: 'USD per 1M tokens'
        }
      },
      {
        id: 'groq',
        name: 'groq',
        displayName: 'Groq',
        model: 'llama-3.3-70b-versatile',
        description: 'Extremadamente rápido, ideal para debugging y respuestas inmediatas',
        capabilities: {
          maxContextLength: 32000,
          supportsCodeGeneration: true,
          supportsImageAnalysis: false,
          supportsJsonMode: true,
          supportsFunctionCalling: false,
          costPerToken: 0.0001,
          speedRating: 10,
          qualityRating: 7
        },
        health: {
          provider: 'groq',
          healthy: true,
          lastCheck: new Date(),
          avgResponseTime: 800,
          errorRate: 2.1,
          uptime: 97.8
        },
        priority: 4,
        recommendedFor: ['Debugging', 'Respuestas rápidas', 'Prototipos'],
        pricing: {
          inputCost: 0.05,
          outputCost: 0.08,
          currency: 'USD per 1M tokens'
        }
      },
      {
        id: 'gemini',
        name: 'gemini',
        displayName: 'Gemini',
        model: 'gemini-2.0-flash-exp',
        description: 'Modelo multimodal de Google, excelente para análisis de imágenes y explicaciones',
        capabilities: {
          maxContextLength: 2000000,
          supportsCodeGeneration: true,
          supportsImageAnalysis: true,
          supportsJsonMode: true,
          supportsFunctionCalling: true,
          costPerToken: 0.0001,
          speedRating: 9,
          qualityRating: 8
        },
        health: {
          provider: 'gemini',
          healthy: true,
          lastCheck: new Date(),
          avgResponseTime: 1200,
          errorRate: 1.8,
          uptime: 98.2
        },
        priority: 5,
        recommendedFor: ['Análisis multimodal', 'Explicaciones', 'Contexto largo'],
        pricing: {
          inputCost: 0.075,
          outputCost: 0.3,
          currency: 'USD per 1M tokens'
        }
      }
    ];

    await new Promise(resolve => setTimeout(resolve, 1000));
    setProviders(mockProviders);
    setIsLoading(false);
  };

  const sortedProviders = [...providers].sort((a, b) => {
    switch (sortBy) {
      case 'speed':
        return b.capabilities.speedRating - a.capabilities.speedRating;
      case 'quality':
        return b.capabilities.qualityRating - a.capabilities.qualityRating;
      case 'cost':
        return a.capabilities.costPerToken - b.capabilities.costPerToken;
      case 'priority':
      default:
        return a.priority - b.priority;
    }
  });

  const getHealthIcon = (health: ProviderHealth) => {
    if (!health.healthy) return <XCircle className="w-4 h-4 text-red-500" />;
    if (health.errorRate > 2) return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    return <CheckCircle className="w-4 h-4 text-green-500" />;
  };

  const getSpeedIndicator = (speed: number) => {
    if (speed >= 9) return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (speed >= 7) return <Minus className="w-4 h-4 text-yellow-500" />;
    return <TrendingDown className="w-4 h-4 text-red-500" />;
  };

  const getQualityStars = (quality: number) => {
    const stars = Math.floor(quality / 2);
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-3 h-3 ${i < stars ? 'text-yellow-500 fill-current' : 'text-gray-300'}`}
      />
    ));
  };

  const currentProviderData = providers.find(p => p.id === selectedProvider);

  return (
    <div className={`bg-[var(--theme-background)] border border-[var(--theme-border)] rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--theme-border)]">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[var(--theme-accent)] rounded-lg">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-[var(--theme-foreground)]">
              Selector de Modelo IA
            </h3>
            <p className="text-sm text-[var(--theme-mutedForeground)]">
              {intelligentRouting?.enabled ? 'Enrutamiento inteligente activo' : 'Selección manual'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-2 hover:bg-[var(--theme-muted)] rounded-lg transition-colors"
          >
            {showDetails ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
          <button
            onClick={loadProviders}
            disabled={isLoading}
            className="p-2 hover:bg-[var(--theme-muted)] rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Intelligent Routing Info */}
      {intelligentRouting?.enabled && (
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border-b border-[var(--theme-border)]">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-medium text-[var(--theme-foreground)]">
              Enrutamiento Inteligente
            </span>
          </div>
          <div className="text-sm text-[var(--theme-mutedForeground)] space-y-1">
            <div>
              <strong>Tipo de solicitud:</strong> {intelligentRouting.currentRequestType}
              <span className="ml-2 text-xs bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">
                {Math.round(intelligentRouting.confidence * 100)}% confianza
              </span>
            </div>
            <div>
              <strong>Modelo sugerido:</strong> {intelligentRouting.suggestedProvider}
            </div>
            <div>
              <strong>Razón:</strong> {intelligentRouting.reasoning}
            </div>
          </div>
        </div>
      )}

      {/* Current Provider Summary */}
      {currentProviderData && (
        <div className="p-4 border-b border-[var(--theme-border)]">
          <div className="flex items-center gap-3 mb-3">
            <div className="font-medium text-[var(--theme-foreground)]">
              {currentProviderData.displayName}
            </div>
            {getHealthIcon(currentProviderData.health)}
            <div className="flex items-center gap-1">
              {getSpeedIndicator(currentProviderData.capabilities.speedRating)}
              <span className="text-sm text-[var(--theme-mutedForeground)]">
                {currentProviderData.capabilities.speedRating}/10
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-[var(--theme-mutedForeground)]">Velocidad</div>
              <div className="font-medium">{currentProviderData.capabilities.speedRating}/10</div>
            </div>
            <div>
              <div className="text-[var(--theme-mutedForeground)]">Calidad</div>
              <div className="flex items-center gap-1">
                {getQualityStars(currentProviderData.capabilities.qualityRating)}
              </div>
            </div>
            <div>
              <div className="text-[var(--theme-mutedForeground)]">Latencia</div>
              <div className="font-medium">{currentProviderData.health.avgResponseTime}ms</div>
            </div>
            <div>
              <div className="text-[var(--theme-mutedForeground)]">Costo</div>
              <div className="font-medium">${currentProviderData.pricing.inputCost}/1M</div>
            </div>
          </div>
        </div>
      )}

      {/* Sort Controls */}
      <div className="p-4 border-b border-[var(--theme-border)]">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-[var(--theme-mutedForeground)]" />
          <span className="text-sm font-medium text-[var(--theme-foreground)]">Ordenar por:</span>
        </div>
        <div className="flex gap-2">
          {[
            { key: 'priority', label: 'Prioridad', icon: Star },
            { key: 'speed', label: 'Velocidad', icon: Zap },
            { key: 'quality', label: 'Calidad', icon: TrendingUp },
            { key: 'cost', label: 'Costo', icon: DollarSign }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setSortBy(key as any)}
              className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm transition-colors ${
                sortBy === key
                  ? 'bg-[var(--theme-accent)] text-white'
                  : 'bg-[var(--theme-muted)] text-[var(--theme-mutedForeground)] hover:bg-[var(--theme-muted)]/80'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Provider List */}
      <div className="p-4 space-y-3">
        {isLoading ? (
          <div className="text-center py-8">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[var(--theme-mutedForeground)]" />
            <p className="text-sm text-[var(--theme-mutedForeground)]">Cargando proveedores...</p>
          </div>
        ) : (
          sortedProviders.map((provider) => (
            <motion.div
              key={provider.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-lg border cursor-pointer transition-all ${
                selectedProvider === provider.id
                  ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10'
                  : 'border-[var(--theme-border)] hover:border-[var(--theme-borderHover)]'
              }`}
              onClick={() => {
                setSelectedProvider(provider.id);
                onProviderChange(provider.id);
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="font-medium text-[var(--theme-foreground)]">
                    {provider.displayName}
                  </div>
                  {getHealthIcon(provider.health)}
                  {intelligentRouting?.suggestedProvider === provider.id && (
                    <div className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded">
                      Sugerido
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {getSpeedIndicator(provider.capabilities.speedRating)}
                  <span className="text-sm text-[var(--theme-mutedForeground)]">
                    {provider.capabilities.speedRating}/10
                  </span>
                </div>
              </div>

              <p className="text-sm text-[var(--theme-mutedForeground)] mb-3">
                {provider.description}
              </p>

              {/* Capabilities */}
              <div className="flex flex-wrap gap-2 mb-3">
                {provider.capabilities.supportsCodeGeneration && (
                  <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded">
                    Código
                  </span>
                )}
                {provider.capabilities.supportsImageAnalysis && (
                  <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-xs rounded">
                    Imágenes
                  </span>
                )}
                {provider.capabilities.supportsJsonMode && (
                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded">
                    JSON
                  </span>
                )}
                {provider.capabilities.supportsFunctionCalling && (
                  <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 text-xs rounded">
                    Funciones
                  </span>
                )}
              </div>

              {/* Details */}
              <AnimatePresence>
                {showDetails && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-[var(--theme-mutedForeground)]">Contexto</div>
                        <div className="font-medium">{provider.capabilities.maxContextLength.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-[var(--theme-mutedForeground)]">Uptime</div>
                        <div className="font-medium">{provider.health.uptime}%</div>
                      </div>
                      <div>
                        <div className="text-[var(--theme-mutedForeground)]">Errores</div>
                        <div className="font-medium">{provider.health.errorRate}%</div>
                      </div>
                      <div>
                        <div className="text-[var(--theme-mutedForeground)]">Prioridad</div>
                        <div className="font-medium">#{provider.priority}</div>
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-[var(--theme-foreground)] mb-2">
                        Recomendado para:
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {provider.recommendedFor.map((rec, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-[var(--theme-muted)] text-[var(--theme-mutedForeground)] text-xs rounded"
                          >
                            {rec}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-[var(--theme-mutedForeground)]">Costo entrada</div>
                        <div className="font-medium">${provider.pricing.inputCost}/1M tokens</div>
                      </div>
                      <div>
                        <div className="text-[var(--theme-mutedForeground)]">Costo salida</div>
                        <div className="font-medium">${provider.pricing.outputCost}/1M tokens</div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
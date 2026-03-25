import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  Zap,
  Brain,
  Cpu,
  Activity,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Gauge,
  Clock,
  Star,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { LLMManager } from '~/lib/providers/manager';
import type { LLMConfig } from '~/lib/providers/interfaces';
import type { ProviderHealthStatus } from '~/lib/providers/registry';

interface ModelSwitcherProps {
  currentConfig: LLMConfig;
  onConfigChange: (config: LLMConfig) => void;
  className?: string;
  disabled?: boolean;
  showHealthStatus?: boolean;
  enableIntelligentSwitching?: boolean;
}

export function ModelSwitcher({
  currentConfig,
  onConfigChange,
  className = '',
  disabled = false,
  showHealthStatus = true,
  enableIntelligentSwitching = true,
}: ModelSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [providers, setProviders] = useState<string[]>([]);
  const [healthStatus, setHealthStatus] = useState<ProviderHealthStatus[]>([]);
  const [providerStats, setProviderStats] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [intelligentMode, setIntelligentMode] = useState(enableIntelligentSwitching);

  // Initialize LLM manager
  const [llmManager, setLlmManager] = useState<LLMManager | null>(null);

  useEffect(() => {
    const initManager = async () => {
      const manager = await LLMManager.getInstance();
      setLlmManager(manager);
      loadProviderData(manager);
    };
    initManager();
  }, []);

  const loadProviderData = useCallback(async (manager: LLMManager) => {
    try {
      const providerNames = manager.getProviderNames();
      const healthData = manager.getProviderHealthStatus();
      const statsData = manager.getProviderStats();

      setProviders(providerNames);
      setHealthStatus(healthData);
      setProviderStats(statsData);
    } catch (error) {
      console.error('Failed to load provider data:', error);
    }
  }, []);

  const handleProviderSelect = useCallback(
    async (providerName: string) => {
      if (!llmManager || disabled) {
        return;
      }

      setIsLoading(true);

      try {
        const newConfig = await llmManager.switchProvider(providerName);
        onConfigChange(newConfig);
        setIsOpen(false);
      } catch (error) {
        console.error('Failed to switch provider:', error);
      } finally {
        setIsLoading(false);
      }
    },
    [llmManager, disabled, onConfigChange],
  );

  const testProvider = useCallback(
    async (providerName: string) => {
      if (!llmManager) {
        return;
      }

      setTestingProvider(providerName);

      try {
        const result = await llmManager.testProvider(providerName);
        console.log(`Provider ${providerName} test result:`, result);

        // Refresh health status after test
        if (llmManager) {
          await loadProviderData(llmManager);
        }
      } catch (error) {
        console.error(`Failed to test provider ${providerName}:`, error);
      } finally {
        setTestingProvider(null);
      }
    },
    [llmManager, loadProviderData],
  );

  const refreshHealthStatus = useCallback(async () => {
    if (!llmManager) {
      return;
    }

    await loadProviderData(llmManager);
  }, [llmManager, loadProviderData]);

  const getProviderIcon = (providerName: string) => {
    const iconMap: Record<string, React.ReactNode> = {
      anthropic: <Brain className="w-4 h-4" />,
      openai: <Sparkles className="w-4 h-4" />,
      groq: <Zap className="w-4 h-4" />,
      deepseek: <Cpu className="w-4 h-4" />,
      gemini: <Star className="w-4 h-4" />,
    };
    return iconMap[providerName.toLowerCase()] || <Activity className="w-4 h-4" />;
  };

  const getHealthIcon = (status: ProviderHealthStatus) => {
    if (status.healthy) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (status.consecutiveErrors < 3) {
      return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    } else {
      return <XCircle className="w-4 h-4 text-red-500" />;
    }
  };

  const getHealthColor = (status: ProviderHealthStatus) => {
    if (status.healthy) {
      return 'text-green-600';
    }

    if (status.consecutiveErrors < 3) {
      return 'text-yellow-600';
    }

    return 'text-red-600';
  };

  const formatResponseTime = (ms: number) => {
    if (ms < 1000) {
      return `${Math.round(ms)}ms`;
    }

    return `${(ms / 1000).toFixed(1)}s`;
  };

  const ProviderCard = ({ providerName }: { providerName: string }) => {
    const status = healthStatus.find((s) => s.provider === providerName);
    const stats = providerStats[providerName];
    const isCurrentProvider = currentConfig.provider === providerName;
    const isTesting = testingProvider === providerName;

    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`
          p-3 rounded-lg border cursor-pointer transition-all
          ${
            isCurrentProvider
              ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10'
              : 'border-[var(--theme-border)] hover:border-[var(--theme-borderHover)]'
          }
          ${!status?.healthy ? 'opacity-60' : ''}
        `}
        onClick={() => handleProviderSelect(providerName)}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            {getProviderIcon(providerName)}
            <span className="font-medium text-[var(--theme-foreground)] capitalize">{providerName}</span>
            {isCurrentProvider && (
              <span className="text-xs bg-[var(--theme-accent)] text-white px-2 py-1 rounded">Current</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isTesting && <RefreshCw className="w-4 h-4 animate-spin text-[var(--theme-accent)]" />}
            {status && getHealthIcon(status)}
          </div>
        </div>

        {showHealthStatus && status && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--theme-mutedForeground)]">Status:</span>
              <span className={getHealthColor(status)}>{status.healthy ? 'Healthy' : 'Unhealthy'}</span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--theme-mutedForeground)]">Response Time:</span>
              <span className="text-[var(--theme-foreground)]">{formatResponseTime(status.avgResponseTime)}</span>
            </div>

            {stats && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--theme-mutedForeground)]">Uptime:</span>
                <span className="text-[var(--theme-foreground)]">{stats.uptime.toFixed(1)}%</span>
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <span className="text-[var(--theme-mutedForeground)]">Last Check:</span>
              <span className="text-[var(--theme-foreground)]">{status.lastCheck.toLocaleTimeString()}</span>
            </div>

            {status.lastError && <div className="text-xs text-red-500 mt-1 truncate">{status.lastError}</div>}
          </div>
        )}

        <div className="flex items-center gap-2 mt-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              testProvider(providerName);
            }}
            disabled={isTesting}
            className="flex items-center gap-1 px-2 py-1 text-xs bg-[var(--theme-muted)] hover:bg-[var(--theme-accent)] hover:text-white rounded transition-colors"
          >
            <Gauge className="w-3 h-3" />
            Test
          </button>

          <div className="flex items-center gap-1 text-xs text-[var(--theme-mutedForeground)]">
            <Clock className="w-3 h-3" />
            {status?.errorCount || 0} errors
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center gap-2">
        {/* Current Provider Display */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          disabled={disabled}
          className="flex items-center gap-2 px-3 py-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg hover:border-[var(--theme-borderHover)] transition-colors disabled:opacity-50"
        >
          {getProviderIcon(currentConfig.provider)}
          <span className="font-medium text-[var(--theme-foreground)] capitalize">{currentConfig.provider}</span>
          <span className="text-sm text-[var(--theme-mutedForeground)]">{currentConfig.model}</span>
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {/* Intelligent Mode Toggle */}
        <button
          onClick={() => setIntelligentMode(!intelligentMode)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
            intelligentMode
              ? 'bg-[var(--theme-accent)] text-white'
              : 'bg-[var(--theme-surface)] border border-[var(--theme-border)]'
          }`}
          title="Toggle intelligent provider selection"
        >
          <Brain className="w-4 h-4" />
          <span className="text-sm">Smart</span>
        </button>

        {/* Refresh Button */}
        <button
          onClick={refreshHealthStatus}
          className="p-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg hover:border-[var(--theme-borderHover)] transition-colors"
          title="Refresh provider status"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Connection Status */}
        <div className="flex items-center gap-2">
          {healthStatus.some((s) => s.healthy) ? (
            <Wifi className="w-4 h-4 text-green-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-500" />
          )}
          <span className="text-sm text-[var(--theme-mutedForeground)]">
            {healthStatus.filter((s) => s.healthy).length}/{healthStatus.length}
          </span>
        </div>
      </div>

      {/* Dropdown Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-2 left-0 right-0 bg-[var(--theme-background)] border border-[var(--theme-border)] rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto"
          >
            <div className="p-3 border-b border-[var(--theme-border)]">
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-[var(--theme-foreground)]">AI Provider Selection</h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-[var(--theme-mutedForeground)] hover:text-[var(--theme-foreground)]"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>

              {intelligentMode && (
                <div className="mt-2 p-2 bg-[var(--theme-accent)]/10 rounded text-sm">
                  <div className="flex items-center gap-2 text-[var(--theme-accent)]">
                    <Brain className="w-4 h-4" />
                    <span>Intelligent mode active</span>
                  </div>
                  <p className="text-[var(--theme-mutedForeground)] mt-1">
                    The system will automatically select the best provider based on your task requirements.
                  </p>
                </div>
              )}
            </div>

            <div className="p-3 space-y-3">
              {providers.map((providerName) => (
                <ProviderCard key={providerName} providerName={providerName} />
              ))}
            </div>

            {/* Summary Stats */}
            <div className="p-3 border-t border-[var(--theme-border)] bg-[var(--theme-muted)]/50">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-[var(--theme-foreground)] font-medium">
                    {healthStatus.filter((s) => s.healthy).length}
                  </div>
                  <div className="text-[var(--theme-mutedForeground)]">Healthy</div>
                </div>
                <div className="text-center">
                  <div className="text-[var(--theme-foreground)] font-medium">
                    {Math.round(healthStatus.reduce((sum, s) => sum + s.avgResponseTime, 0) / healthStatus.length)}ms
                  </div>
                  <div className="text-[var(--theme-mutedForeground)]">Avg Response</div>
                </div>
                <div className="text-center">
                  <div className="text-[var(--theme-foreground)] font-medium">
                    {Object.values(providerStats).reduce((sum, s) => sum + (s.uptime || 0), 0) /
                      Object.keys(providerStats).length || 0}
                    %
                  </div>
                  <div className="text-[var(--theme-mutedForeground)]">Avg Uptime</div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-[var(--theme-background)]/80 flex items-center justify-center rounded-lg">
          <RefreshCw className="w-5 h-5 animate-spin text-[var(--theme-accent)]" />
        </div>
      )}
    </div>
  );
}

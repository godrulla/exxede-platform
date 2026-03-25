import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@nanostores/react';
import {
  Activity,
  Zap,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  HardDrive,
  Wifi,
  Monitor,
  Gauge,
  RefreshCw,
  Download,
  BarChart3,
  Eye,
  EyeOff,
  Info,
  X,
} from 'lucide-react';
import {
  performanceStore,
  getPerformanceMonitor,
  formatBytes,
  formatDuration,
  getMetricStatus,
  type PerformanceMetrics,
  type PerformanceRecommendation,
  type PerformanceReport,
} from '~/lib/performance/performance-monitor';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface PerformanceDashboardProps {
  className?: string;
  isMinimized?: boolean;
  onToggleMinimize?: () => void;
}

export function PerformanceDashboard({
  className = '',
  isMinimized = false,
  onToggleMinimize,
}: PerformanceDashboardProps) {
  const { t } = useLanguage();
  const metrics = useStore(performanceStore);
  const [report, setReport] = useState<PerformanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'metrics' | 'recommendations' | 'resources'>('overview');
  const monitor = getPerformanceMonitor();

  useEffect(() => {
    generateReport();

    const interval = setInterval(generateReport, 30000);

    // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const generateReport = async () => {
    setIsLoading(true);

    try {
      const newReport = monitor.generatePerformanceReport();
      setReport(newReport);
    } catch (error) {
      console.error('Failed to generate performance report:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) {
      return 'text-green-600';
    }

    if (score >= 80) {
      return 'text-yellow-600';
    }

    if (score >= 70) {
      return 'text-orange-600';
    }

    return 'text-red-600';
  };

  const getStatusIcon = (status: 'good' | 'needs-improvement' | 'poor') => {
    switch (status) {
      case 'good':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'needs-improvement':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      case 'poor':
        return <XCircle className="w-4 h-4 text-red-600" />;
    }
  };

  const MetricCard = ({
    title,
    value,
    unit = '',
    status,
    icon,
    description,
    trend,
  }: {
    title: string;
    value: number;
    unit?: string;
    status: 'good' | 'needs-improvement' | 'poor';
    icon: React.ReactNode;
    description: string;
    trend?: 'up' | 'down' | 'stable';
  }) => (
    <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4 hover:border-[var(--theme-borderHover)] transition-colors">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="text-[var(--theme-accent)]">{icon}</div>
          <h3 className="font-medium text-[var(--theme-foreground)]">{title}</h3>
        </div>
        <div className="flex items-center gap-2">
          {trend && (
            <div
              className={`${trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-gray-500'}`}
            >
              {trend === 'up' ? (
                <TrendingUp className="w-4 h-4" />
              ) : trend === 'down' ? (
                <TrendingDown className="w-4 h-4" />
              ) : (
                <div className="w-4 h-4" />
              )}
            </div>
          )}
          {getStatusIcon(status)}
        </div>
      </div>
      <div className="mb-2">
        <span className="text-2xl font-bold text-[var(--theme-foreground)]">{value.toFixed(value < 10 ? 2 : 0)}</span>
        <span className="text-sm text-[var(--theme-mutedForeground)] ml-1">{unit}</span>
      </div>
      <p className="text-xs text-[var(--theme-mutedForeground)]">{description}</p>
    </div>
  );

  const RecommendationCard = ({ recommendation }: { recommendation: PerformanceRecommendation }) => {
    const getTypeColor = (type: PerformanceRecommendation['type']) => {
      switch (type) {
        case 'critical':
          return 'border-red-500 bg-red-50 dark:bg-red-900/20';
        case 'warning':
          return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20';
        case 'info':
          return 'border-blue-500 bg-blue-50 dark:bg-blue-900/20';
      }
    };

    const getTypeIcon = (type: PerformanceRecommendation['type']) => {
      switch (type) {
        case 'critical':
          return <XCircle className="w-4 h-4 text-red-600" />;
        case 'warning':
          return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
        case 'info':
          return <Info className="w-4 h-4 text-blue-600" />;
      }
    };

    return (
      <div className={`border rounded-lg p-4 ${getTypeColor(recommendation.type)}`}>
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-1">{getTypeIcon(recommendation.type)}</div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-[var(--theme-foreground)]">{recommendation.title}</h4>
              <div className="flex items-center gap-2 text-xs text-[var(--theme-mutedForeground)]">
                <span className="px-2 py-1 bg-[var(--theme-muted)] rounded">{recommendation.impact} impact</span>
                <span className="px-2 py-1 bg-[var(--theme-muted)] rounded">{recommendation.effort} effort</span>
              </div>
            </div>
            <p className="text-sm text-[var(--theme-mutedForeground)] mb-3">{recommendation.description}</p>
            <div className="bg-[var(--theme-background)] rounded p-3 mb-3">
              <h5 className="font-medium text-[var(--theme-foreground)] mb-2">Action Required:</h5>
              <p className="text-sm text-[var(--theme-mutedForeground)]">{recommendation.action}</p>
            </div>
            {recommendation.resources && (
              <div className="flex flex-wrap gap-2">
                {recommendation.resources.map((resource, index) => (
                  <a
                    key={index}
                    href={resource}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[var(--theme-accent)] hover:underline"
                  >
                    Learn more →
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (isMinimized) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`fixed bottom-4 right-4 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-3 shadow-lg z-50 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-[var(--theme-accent)]" />
            <span className="text-sm font-medium text-[var(--theme-foreground)]">Performance</span>
          </div>
          {report && (
            <div className="flex items-center gap-2">
              <div className={`text-sm font-bold ${getScoreColor(report.score)}`}>{report.score}/100</div>
              <div className="text-xs text-[var(--theme-mutedForeground)]">Grade {report.grade}</div>
            </div>
          )}
          <button onClick={onToggleMinimize} className="p-1 hover:bg-[var(--theme-muted)] rounded">
            <Eye className="w-4 h-4 text-[var(--theme-mutedForeground)]" />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div
      className={`bg-[var(--theme-background)] border border-[var(--theme-border)] rounded-lg shadow-lg ${className}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[var(--theme-border)]">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[var(--theme-accent)] rounded-lg">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--theme-foreground)]">Performance Dashboard</h2>
            <p className="text-sm text-[var(--theme-mutedForeground)]">
              Real-time performance monitoring and optimization
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={generateReport}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 py-2 bg-[var(--theme-accent)] text-white rounded-lg hover:bg-[var(--theme-accent)]/90 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {onToggleMinimize && (
            <button onClick={onToggleMinimize} className="p-2 hover:bg-[var(--theme-muted)] rounded-lg">
              <EyeOff className="w-4 h-4 text-[var(--theme-mutedForeground)]" />
            </button>
          )}
        </div>
      </div>

      {/* Performance Score */}
      {report && (
        <div className="p-4 border-b border-[var(--theme-border)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className={`text-3xl font-bold ${getScoreColor(report.score)}`}>{report.score}</div>
                <div className="text-sm text-[var(--theme-mutedForeground)]">/100</div>
              </div>
              <div className="flex items-center gap-2">
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(report.score)}`}>
                  Grade {report.grade}
                </div>
                <div className="text-sm text-[var(--theme-mutedForeground)]">{report.summary}</div>
              </div>
            </div>
            <div className="text-xs text-[var(--theme-mutedForeground)]">
              Last updated: {report.timestamp.toLocaleTimeString()}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[var(--theme-border)]">
        {[
          { id: 'overview', label: 'Overview', icon: <Monitor className="w-4 h-4" /> },
          { id: 'metrics', label: 'Metrics', icon: <BarChart3 className="w-4 h-4" /> },
          { id: 'recommendations', label: 'Recommendations', icon: <AlertTriangle className="w-4 h-4" /> },
          { id: 'resources', label: 'Resources', icon: <Wifi className="w-4 h-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
              selectedTab === tab.id
                ? 'bg-[var(--theme-accent)] text-white'
                : 'text-[var(--theme-mutedForeground)] hover:text-[var(--theme-foreground)] hover:bg-[var(--theme-muted)]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="p-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {selectedTab === 'overview' && (
              <div className="space-y-6">
                {/* Core Web Vitals */}
                <div>
                  <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Core Web Vitals</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <MetricCard
                      title="First Contentful Paint"
                      value={metrics.fcp}
                      unit="ms"
                      status={getMetricStatus(metrics.fcp, { good: 1800, poor: 3000 })}
                      icon={<Zap className="w-4 h-4" />}
                      description="Time until first content appears"
                    />
                    <MetricCard
                      title="Largest Contentful Paint"
                      value={metrics.lcp}
                      unit="ms"
                      status={getMetricStatus(metrics.lcp, { good: 2500, poor: 4000 })}
                      icon={<Clock className="w-4 h-4" />}
                      description="Time until largest content renders"
                    />
                    <MetricCard
                      title="Cumulative Layout Shift"
                      value={metrics.cls}
                      status={getMetricStatus(metrics.cls, { good: 0.1, poor: 0.25 })}
                      icon={<Activity className="w-4 h-4" />}
                      description="Visual stability score"
                    />
                  </div>
                </div>

                {/* Memory Usage */}
                <div>
                  <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Memory Usage</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <MetricCard
                      title="Used Memory"
                      value={metrics.memoryUsage.usedJSHeapSize / 1024 / 1024}
                      unit="MB"
                      status={
                        metrics.memoryUsage.usedJSHeapSize / metrics.memoryUsage.jsHeapSizeLimit < 0.7
                          ? 'good'
                          : 'needs-improvement'
                      }
                      icon={<HardDrive className="w-4 h-4" />}
                      description="Current JavaScript heap usage"
                    />
                    <MetricCard
                      title="Memory Limit"
                      value={metrics.memoryUsage.jsHeapSizeLimit / 1024 / 1024}
                      unit="MB"
                      status="good"
                      icon={<Gauge className="w-4 h-4" />}
                      description="Maximum available memory"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'metrics' && (
              <div className="space-y-6">
                {/* Detailed Metrics */}
                <div>
                  <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">
                    Detailed Performance Metrics
                  </h3>
                  <div className="space-y-4">
                    {/* Navigation Timing */}
                    <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
                      <h4 className="font-medium text-[var(--theme-foreground)] mb-3">Navigation Timing</h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">DOM Content Loaded</div>
                          <div className="font-medium text-[var(--theme-foreground)]">
                            {formatDuration(metrics.navigationTiming.domContentLoaded)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">Load Complete</div>
                          <div className="font-medium text-[var(--theme-foreground)]">
                            {formatDuration(metrics.navigationTiming.loadComplete)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">TTFB</div>
                          <div className="font-medium text-[var(--theme-foreground)]">
                            {formatDuration(metrics.navigationTiming.ttfb)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">DOM Interactive</div>
                          <div className="font-medium text-[var(--theme-foreground)]">
                            {formatDuration(metrics.navigationTiming.domInteractive)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Application Metrics */}
                    <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
                      <h4 className="font-medium text-[var(--theme-foreground)] mb-3">Application Metrics</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">Avg Chat Response</div>
                          <div className="font-medium text-[var(--theme-foreground)]">
                            {metrics.chatResponseTime.length > 0
                              ? formatDuration(
                                  metrics.chatResponseTime.reduce((a, b) => a + b, 0) / metrics.chatResponseTime.length,
                                )
                              : 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">WebContainer Boot</div>
                          <div className="font-medium text-[var(--theme-foreground)]">
                            {metrics.webContainerBootTime > 0 ? formatDuration(metrics.webContainerBootTime) : 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--theme-mutedForeground)]">Error Rate</div>
                          <div className="font-medium text-[var(--theme-foreground)]">{metrics.errorRate}/min</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'recommendations' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-[var(--theme-foreground)]">Performance Recommendations</h3>
                  <div className="text-sm text-[var(--theme-mutedForeground)]">
                    {report?.recommendations.length || 0} recommendations
                  </div>
                </div>
                {report?.recommendations.length ? (
                  <div className="space-y-4">
                    {report.recommendations.map((recommendation, index) => (
                      <RecommendationCard key={index} recommendation={recommendation} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-[var(--theme-foreground)] mb-2">No Issues Found</h4>
                    <p className="text-[var(--theme-mutedForeground)]">
                      Your application is performing well with no optimization recommendations.
                    </p>
                  </div>
                )}
              </div>
            )}

            {selectedTab === 'resources' && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-[var(--theme-foreground)]">Resource Usage</h3>
                <div className="space-y-4">
                  {metrics.resourceTiming.length > 0 ? (
                    <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg overflow-hidden">
                      <div className="p-4 border-b border-[var(--theme-border)]">
                        <h4 className="font-medium text-[var(--theme-foreground)]">Resource Loading Times</h4>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {metrics.resourceTiming.slice(0, 20).map((resource, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 border-b border-[var(--theme-border)] last:border-b-0"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-[var(--theme-foreground)] truncate">
                                {resource.name.split('/').pop()}
                              </div>
                              <div className="text-xs text-[var(--theme-mutedForeground)]">{resource.type}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium text-[var(--theme-foreground)]">
                                {formatDuration(resource.duration)}
                              </div>
                              <div className="text-xs text-[var(--theme-mutedForeground)]">
                                {formatBytes(resource.size)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Download className="w-12 h-12 text-[var(--theme-mutedForeground)] mx-auto mb-4" />
                      <p className="text-[var(--theme-mutedForeground)]">No resource timing data available</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart,
} from 'recharts';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Clock,
  Zap,
  AlertCircle,
  CheckCircle,
  Brain,
  BarChart3,
  Download,
  RefreshCw,
  Calendar,
  Target,
  Sparkles,
} from 'lucide-react';
import { aiAnalyticsService } from '~/lib/ai/analytics-service';
import type { AIUsageMetrics, CostAnalysis, UsagePattern } from '~/lib/ai/analytics-service';

interface AnalyticsDashboardProps {
  className?: string;
}

export function AnalyticsDashboard({ className = '' }: AnalyticsDashboardProps) {
  const [metrics, setMetrics] = useState<AIUsageMetrics | null>(null);
  const [costAnalysis, setCostAnalysis] = useState<CostAnalysis | null>(null);
  const [usagePatterns, setUsagePatterns] = useState<UsagePattern | null>(null);
  const [timeRange, setTimeRange] = useState<'hour' | 'day' | 'week' | 'month'>('day');
  const [selectedTab, setSelectedTab] = useState<'overview' | 'usage' | 'cost' | 'patterns'>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [realTimeStats, setRealTimeStats] = useState<any>(null);

  useEffect(() => {
    loadAnalytics();

    // Set up real-time updates
    const interval = setInterval(() => {
      const stats = aiAnalyticsService.getRealTimeStats();
      setRealTimeStats(stats);
    }, 5000);

    return () => clearInterval(interval);
  }, [timeRange]);

  const loadAnalytics = async () => {
    setIsLoading(true);

    try {
      const usageMetrics = aiAnalyticsService.getUsageMetrics(timeRange);
      const cost = aiAnalyticsService.getCostAnalysis();
      const patterns = aiAnalyticsService.getUsagePatterns();
      const realTime = aiAnalyticsService.getRealTimeStats();

      setMetrics(usageMetrics);
      setCostAnalysis(cost);
      setUsagePatterns(patterns);
      setRealTimeStats(realTime);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportData = () => {
    try {
      const data = aiAnalyticsService.exportAnalytics();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `exxede-ai-analytics-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export data:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 4,
    }).format(amount);
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) {
      return `${Math.round(ms)}ms`;
    }

    if (ms < 60000) {
      return `${(ms / 1000).toFixed(1)}s`;
    }

    return `${(ms / 60000).toFixed(1)}m`;
  };

  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value <= thresholds.good) {
      return 'text-green-600';
    }

    if (value <= thresholds.warning) {
      return 'text-yellow-600';
    }

    return 'text-red-600';
  };

  const MetricCard = ({
    title,
    value,
    unit,
    icon,
    trend,
    color = 'text-[var(--theme-accent)]',
  }: {
    title: string;
    value: string | number;
    unit?: string;
    icon: React.ReactNode;
    trend?: { value: number; positive: boolean };
    color?: string;
  }) => (
    <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div className={`p-2 rounded-lg ${color.replace('text-', 'bg-')}/10`}>
          <div className={color}>{icon}</div>
        </div>
        {trend && (
          <div className={`flex items-center text-sm ${trend.positive ? 'text-green-600' : 'text-red-600'}`}>
            {trend.positive ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
            {Math.abs(trend.value)}%
          </div>
        )}
      </div>
      <div className="mt-3">
        <div className="text-2xl font-bold text-[var(--theme-foreground)]">
          {value}
          {unit && <span className="text-sm text-[var(--theme-mutedForeground)] ml-1">{unit}</span>}
        </div>
        <div className="text-sm text-[var(--theme-mutedForeground)] mt-1">{title}</div>
      </div>
    </div>
  );

  const colors = ['#007bff', '#28a745', '#ffc107', '#dc3545', '#6f42c1', '#20c997'];

  if (isLoading) {
    return (
      <div className={`flex items-center justify-center h-64 ${className}`}>
        <RefreshCw className="w-8 h-8 animate-spin text-[var(--theme-accent)]" />
      </div>
    );
  }

  return (
    <div className={`bg-[var(--theme-background)] rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-[var(--theme-border)]">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[var(--theme-accent)] rounded-lg">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[var(--theme-foreground)]">AI Analytics Dashboard</h2>
            <p className="text-sm text-[var(--theme-mutedForeground)]">Monitor AI usage, performance, and costs</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Time Range Selector */}
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as any)}
            className="px-3 py-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg text-[var(--theme-foreground)]"
          >
            <option value="hour">Last Hour</option>
            <option value="day">Last Day</option>
            <option value="week">Last Week</option>
            <option value="month">Last Month</option>
          </select>

          <button
            onClick={loadAnalytics}
            className="p-2 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg hover:border-[var(--theme-borderHover)] transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={exportData}
            className="flex items-center gap-2 px-3 py-2 bg-[var(--theme-accent)] text-white rounded-lg hover:bg-[var(--theme-accent)]/90 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Real-time Status */}
      {realTimeStats && (
        <div className="p-4 bg-[var(--theme-muted)]/30 border-b border-[var(--theme-border)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div
                  className={`w-2 h-2 rounded-full ${realTimeStats.activeSession ? 'bg-green-500' : 'bg-gray-400'}`}
                />
                <span className="text-sm text-[var(--theme-foreground)]">
                  {realTimeStats.activeSession ? 'Active Session' : 'No Active Session'}
                </span>
              </div>
              {realTimeStats.activeSession && (
                <div className="text-sm text-[var(--theme-mutedForeground)]">
                  {formatDuration(realTimeStats.sessionDuration)} • {realTimeStats.sessionRequests} requests
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="text-[var(--theme-mutedForeground)]">
                Recent: {realTimeStats.recentRequests} requests
              </span>
              {realTimeStats.recentErrors > 0 && (
                <span className="text-red-500">{realTimeStats.recentErrors} errors</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-[var(--theme-border)]">
        {[
          { id: 'overview', label: 'Overview', icon: <Activity className="w-4 h-4" /> },
          { id: 'usage', label: 'Usage', icon: <BarChart3 className="w-4 h-4" /> },
          { id: 'cost', label: 'Cost', icon: <DollarSign className="w-4 h-4" /> },
          { id: 'patterns', label: 'Patterns', icon: <Target className="w-4 h-4" /> },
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
      <div className="p-6">
        {selectedTab === 'overview' && metrics && (
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Total Requests"
                value={metrics.totalRequests}
                icon={<Activity className="w-5 h-5" />}
              />
              <MetricCard
                title="Success Rate"
                value={((metrics.successfulRequests / metrics.totalRequests) * 100).toFixed(1)}
                unit="%"
                icon={<CheckCircle className="w-5 h-5" />}
                color="text-green-600"
              />
              <MetricCard
                title="Avg Response Time"
                value={formatDuration(metrics.averageResponseTime)}
                icon={<Clock className="w-5 h-5" />}
                color="text-blue-600"
              />
              <MetricCard
                title="Error Rate"
                value={metrics.errorRate.toFixed(1)}
                unit="%"
                icon={<AlertCircle className="w-5 h-5" />}
                color={getStatusColor(metrics.errorRate, { good: 5, warning: 10 })}
              />
            </div>

            {/* Provider Usage */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
                <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Provider Usage</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={metrics.topProviders}
                      dataKey="count"
                      nameKey="provider"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {metrics.topProviders.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
                <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Top Models</h3>
                <div className="space-y-3">
                  {metrics.topModels.slice(0, 5).map((model, index) => (
                    <div key={model.model} className="flex items-center justify-between">
                      <span className="text-sm text-[var(--theme-foreground)]">{model.model}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-[var(--theme-mutedForeground)]">
                          {model.percentage.toFixed(1)}%
                        </span>
                        <div className="w-16 bg-[var(--theme-muted)] rounded-full h-2">
                          <div
                            className="bg-[var(--theme-accent)] h-2 rounded-full"
                            style={{ width: `${model.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedTab === 'cost' && costAnalysis && (
          <div className="space-y-6">
            {/* Cost Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Total Cost"
                value={formatCurrency(costAnalysis.totalCost)}
                icon={<DollarSign className="w-5 h-5" />}
                color="text-green-600"
              />
              <MetricCard
                title="Projected Monthly"
                value={formatCurrency(costAnalysis.projectedMonthlyCost)}
                icon={<Calendar className="w-5 h-5" />}
                color="text-blue-600"
              />
              <MetricCard
                title="Efficiency Score"
                value={costAnalysis.costEfficiencyScore.toFixed(0)}
                unit="/100"
                icon={<Target className="w-5 h-5" />}
                color="text-purple-600"
              />
              <MetricCard
                title="Avg Cost/Request"
                value={formatCurrency(costAnalysis.totalCost / (metrics?.totalRequests || 1))}
                icon={<Zap className="w-5 h-5" />}
                color="text-orange-600"
              />
            </div>

            {/* Cost Trend */}
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Cost Trend (Last 7 Days)</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={costAnalysis.costTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={(value: string | number) => new Date(value).toLocaleDateString()} />
                  <YAxis tickFormatter={(value: number) => formatCurrency(value)} />
                  <Tooltip
                    labelFormatter={(value: string | number) => new Date(value).toLocaleDateString()}
                    formatter={(value: number) => [formatCurrency(value), 'Cost']}
                  />
                  <Area type="monotone" dataKey="cost" stroke="#007bff" fill="#007bff" fillOpacity={0.3} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Recommendations */}
            {costAnalysis.recommendations.length > 0 && (
              <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
                <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">
                  Cost Optimization Recommendations
                </h3>
                <div className="space-y-3">
                  {costAnalysis.recommendations.map((rec, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-[var(--theme-muted)]/30 rounded-lg">
                      <Sparkles className="w-5 h-5 text-[var(--theme-accent)] mt-0.5" />
                      <div className="flex-1">
                        <p className="text-sm text-[var(--theme-foreground)]">{rec.message}</p>
                        <p className="text-xs text-[var(--theme-mutedForeground)] mt-1">
                          Potential savings: {formatCurrency(rec.potentialSavings)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {selectedTab === 'patterns' && usagePatterns && (
          <div className="space-y-6">
            {/* Usage by Time of Day */}
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Usage by Time of Day</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={Object.entries(usagePatterns.timeOfDay).map(([time, count]) => ({ time, count }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#007bff" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Usage by Day of Week */}
            <div className="bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg p-4">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)] mb-4">Usage by Day of Week</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={Object.entries(usagePatterns.dayOfWeek).map(([day, count]) => ({ day, count }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#28a745" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Session Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MetricCard
                title="Avg Session Length"
                value={usagePatterns.averageSessionLength.toFixed(1)}
                unit="min"
                icon={<Clock className="w-5 h-5" />}
                color="text-blue-600"
              />
              <MetricCard
                title="Peak Hours"
                value={usagePatterns.peakUsageHours.join(', ')}
                icon={<TrendingUp className="w-5 h-5" />}
                color="text-green-600"
              />
              <MetricCard
                title="Common Requests"
                value={usagePatterns.commonRequestTypes[0]?.type || 'N/A'}
                icon={<Brain className="w-5 h-5" />}
                color="text-purple-600"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

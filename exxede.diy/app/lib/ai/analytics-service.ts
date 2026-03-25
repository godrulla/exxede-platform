import { logDebug, logAI } from '~/lib/services/logService';
import { conversationManager } from './conversation-manager';
import { LLMManager } from '~/lib/providers/manager';

export interface AIUsageMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  totalTokensUsed: number;
  totalCost: number;
  requestsPerHour: number;
  errorRate: number;
  topProviders: Array<{ provider: string; count: number; percentage: number }>;
  topModels: Array<{ model: string; count: number; percentage: number }>;
}

export interface ProviderAnalytics {
  provider: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  totalTokens: number;
  totalCost: number;
  errorRate: number;
  healthScore: number;
  lastUsed: Date;
  usage: Array<{
    timestamp: Date;
    success: boolean;
    responseTime: number;
    tokens: number;
    cost: number;
  }>;
}

export interface UsagePattern {
  timeOfDay: Record<string, number>;
  dayOfWeek: Record<string, number>;
  providerPreference: Record<string, number>;
  averageSessionLength: number;
  peakUsageHours: string[];
  commonRequestTypes: Array<{ type: string; count: number; percentage: number }>;
}

export interface CostAnalysis {
  totalCost: number;
  costByProvider: Record<string, number>;
  costByModel: Record<string, number>;
  projectedMonthlyCost: number;
  costTrend: Array<{ date: Date; cost: number }>;
  costEfficiencyScore: number;
  recommendations: Array<{
    type: 'cost_optimization' | 'usage_optimization' | 'provider_switch';
    message: string;
    potentialSavings: number;
  }>;
}

export class AIAnalyticsService {
  private static instance: AIAnalyticsService;
  private usageData: Array<{
    timestamp: Date;
    provider: string;
    model: string;
    success: boolean;
    responseTime: number;
    tokens: number;
    cost: number;
    requestType: string;
  }> = [];

  private sessionsData: Array<{
    sessionId: string;
    startTime: Date;
    endTime: Date;
    requestCount: number;
    totalCost: number;
    providers: string[];
  }> = [];

  private currentSession: {
    id: string;
    startTime: Date;
    requestCount: number;
    totalCost: number;
    providers: Set<string>;
  } | null = null;

  private constructor() {
    this.initializeSession();
    this.loadPersistedData();
  }

  static getInstance(): AIAnalyticsService {
    if (!AIAnalyticsService.instance) {
      AIAnalyticsService.instance = new AIAnalyticsService();
    }

    return AIAnalyticsService.instance;
  }

  private initializeSession(): void {
    this.currentSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      startTime: new Date(),
      requestCount: 0,
      totalCost: 0,
      providers: new Set(),
    };
  }

  private loadPersistedData(): void {
    try {
      const data = localStorage.getItem('exxede_ai_analytics');

      if (data) {
        const parsed = JSON.parse(data);

        // Restore usage data
        this.usageData =
          parsed.usageData?.map((item: any) => ({
            ...item,
            timestamp: new Date(item.timestamp),
          })) || [];

        // Restore sessions data
        this.sessionsData =
          parsed.sessionsData?.map((session: any) => ({
            ...session,
            startTime: new Date(session.startTime),
            endTime: new Date(session.endTime),
          })) || [];

        logAI('AI analytics data loaded', {
          usageRecords: this.usageData.length,
          sessions: this.sessionsData.length,
        });
      }
    } catch (error) {
      logAI('Failed to load analytics data', { error });
    }
  }

  private saveData(): void {
    try {
      const data = {
        usageData: this.usageData,
        sessionsData: this.sessionsData,
        lastSaved: new Date(),
      };

      localStorage.setItem('exxede_ai_analytics', JSON.stringify(data));
      logAI('AI analytics data saved');
    } catch (error) {
      logAI('Failed to save analytics data', { error });
    }
  }

  // Track AI usage
  trackRequest(
    provider: string,
    model: string,
    success: boolean,
    responseTime: number,
    tokens: number,
    cost: number,
    requestType: string = 'chat',
  ): void {
    const record = {
      timestamp: new Date(),
      provider,
      model,
      success,
      responseTime,
      tokens,
      cost,
      requestType,
    };

    this.usageData.push(record);

    // Update current session
    if (this.currentSession) {
      this.currentSession.requestCount++;
      this.currentSession.totalCost += cost;
      this.currentSession.providers.add(provider);
    }

    // Keep only last 10,000 records to prevent memory issues
    if (this.usageData.length > 10000) {
      this.usageData = this.usageData.slice(-10000);
    }

    this.saveData();

    logAI('AI request tracked', {
      provider,
      model,
      success,
      responseTime,
      tokens,
      cost,
    });
  }

  // End current session
  endSession(): void {
    if (this.currentSession) {
      this.sessionsData.push({
        sessionId: this.currentSession.id,
        startTime: this.currentSession.startTime,
        endTime: new Date(),
        requestCount: this.currentSession.requestCount,
        totalCost: this.currentSession.totalCost,
        providers: Array.from(this.currentSession.providers),
      });

      this.initializeSession();
      this.saveData();

      logAI('AI session ended', {
        sessionId: this.currentSession.id,
        duration: Date.now() - this.currentSession.startTime.getTime(),
      });
    }
  }

  // Analytics methods
  getUsageMetrics(timeRange: 'hour' | 'day' | 'week' | 'month' = 'day'): AIUsageMetrics {
    const cutoffTime = this.getTimeRangeCutoff(timeRange);
    const recentData = this.usageData.filter((record) => record.timestamp >= cutoffTime);

    const totalRequests = recentData.length;
    const successfulRequests = recentData.filter((r) => r.success).length;
    const failedRequests = totalRequests - successfulRequests;

    const averageResponseTime = recentData.reduce((sum, r) => sum + r.responseTime, 0) / totalRequests || 0;
    const totalTokensUsed = recentData.reduce((sum, r) => sum + r.tokens, 0);
    const totalCost = recentData.reduce((sum, r) => sum + r.cost, 0);

    const hoursInRange = this.getHoursInRange(timeRange);
    const requestsPerHour = totalRequests / hoursInRange;
    const errorRate = (failedRequests / totalRequests) * 100 || 0;

    // Provider usage analysis
    const providerCounts = new Map<string, number>();
    recentData.forEach((record) => {
      providerCounts.set(record.provider, (providerCounts.get(record.provider) || 0) + 1);
    });

    const topProviders = Array.from(providerCounts.entries())
      .map(([provider, count]) => ({
        provider,
        count,
        percentage: (count / totalRequests) * 100,
      }))
      .sort((a, b) => b.count - a.count);

    // Model usage analysis
    const modelCounts = new Map<string, number>();
    recentData.forEach((record) => {
      modelCounts.set(record.model, (modelCounts.get(record.model) || 0) + 1);
    });

    const topModels = Array.from(modelCounts.entries())
      .map(([model, count]) => ({
        model,
        count,
        percentage: (count / totalRequests) * 100,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalRequests,
      successfulRequests,
      failedRequests,
      averageResponseTime,
      totalTokensUsed,
      totalCost,
      requestsPerHour,
      errorRate,
      topProviders,
      topModels,
    };
  }

  getProviderAnalytics(provider: string): ProviderAnalytics {
    const providerData = this.usageData.filter((record) => record.provider === provider);

    const totalRequests = providerData.length;
    const successfulRequests = providerData.filter((r) => r.success).length;
    const failedRequests = totalRequests - successfulRequests;

    const averageResponseTime = providerData.reduce((sum, r) => sum + r.responseTime, 0) / totalRequests || 0;
    const totalTokens = providerData.reduce((sum, r) => sum + r.tokens, 0);
    const totalCost = providerData.reduce((sum, r) => sum + r.cost, 0);
    const errorRate = (failedRequests / totalRequests) * 100 || 0;

    // Health score calculation (0-100)
    const healthScore = Math.max(0, 100 - errorRate * 2 - Math.min(30, averageResponseTime / 100));

    const lastUsed =
      providerData.length > 0 ? new Date(Math.max(...providerData.map((r) => r.timestamp.getTime()))) : new Date(0);

    const usage = providerData.map((record) => ({
      timestamp: record.timestamp,
      success: record.success,
      responseTime: record.responseTime,
      tokens: record.tokens,
      cost: record.cost,
    }));

    return {
      provider,
      totalRequests,
      successfulRequests,
      failedRequests,
      averageResponseTime,
      totalTokens,
      totalCost,
      errorRate,
      healthScore,
      lastUsed,
      usage,
    };
  }

  getUsagePatterns(): UsagePattern {
    const timeOfDay: Record<string, number> = {};
    const dayOfWeek: Record<string, number> = {};
    const providerPreference: Record<string, number> = {};

    // Initialize time buckets
    for (let i = 0; i < 24; i++) {
      timeOfDay[`${i}:00`] = 0;
    }

    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    daysOfWeek.forEach((day) => {
      dayOfWeek[day] = 0;
    });

    // Analyze usage patterns
    this.usageData.forEach((record) => {
      const hour = `${record.timestamp.getHours()}:00`;
      const day = daysOfWeek[record.timestamp.getDay()];

      timeOfDay[hour]++;
      dayOfWeek[day]++;
      providerPreference[record.provider] = (providerPreference[record.provider] || 0) + 1;
    });

    // Calculate average session length
    const averageSessionLength =
      this.sessionsData.reduce((sum, session) => {
        const duration = session.endTime.getTime() - session.startTime.getTime();
        return sum + duration;
      }, 0) /
        this.sessionsData.length /
        1000 /
        60 || 0; // in minutes

    // Find peak usage hours
    const peakUsageHours = Object.entries(timeOfDay)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([hour]) => hour);

    // Analyze common request types
    const requestTypeCounts = new Map<string, number>();
    this.usageData.forEach((record) => {
      requestTypeCounts.set(record.requestType, (requestTypeCounts.get(record.requestType) || 0) + 1);
    });

    const totalRequests = this.usageData.length;
    const commonRequestTypes = Array.from(requestTypeCounts.entries())
      .map(([type, count]) => ({
        type,
        count,
        percentage: (count / totalRequests) * 100,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      timeOfDay,
      dayOfWeek,
      providerPreference,
      averageSessionLength,
      peakUsageHours,
      commonRequestTypes,
    };
  }

  getCostAnalysis(): CostAnalysis {
    const totalCost = this.usageData.reduce((sum, record) => sum + record.cost, 0);

    const costByProvider: Record<string, number> = {};
    const costByModel: Record<string, number> = {};

    this.usageData.forEach((record) => {
      costByProvider[record.provider] = (costByProvider[record.provider] || 0) + record.cost;
      costByModel[record.model] = (costByModel[record.model] || 0) + record.cost;
    });

    // Calculate projected monthly cost based on recent usage
    const last30Days = this.usageData.filter((record) => {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return record.timestamp >= thirtyDaysAgo;
    });

    const recentCost = last30Days.reduce((sum, record) => sum + record.cost, 0);
    const projectedMonthlyCost = last30Days.length > 0 ? recentCost : totalCost;

    // Cost trend analysis (last 7 days)
    const costTrend: Array<{ date: Date; cost: number }> = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

      const dayCost = this.usageData
        .filter((record) => record.timestamp >= dayStart && record.timestamp < dayEnd)
        .reduce((sum, record) => sum + record.cost, 0);

      costTrend.push({ date: dayStart, cost: dayCost });
    }

    // Cost efficiency score (0-100)
    const avgCostPerRequest = totalCost / this.usageData.length || 0;
    const costEfficiencyScore = Math.max(0, 100 - avgCostPerRequest * 10000); // Adjust scale as needed

    // Generate recommendations
    const recommendations: Array<{
      type: 'cost_optimization' | 'usage_optimization' | 'provider_switch';
      message: string;
      potentialSavings: number;
    }> = [];

    // Find most expensive provider
    const sortedProviders = Object.entries(costByProvider).sort((a, b) => b[1] - a[1]);

    if (sortedProviders.length > 1) {
      const mostExpensive = sortedProviders[0];
      const cheapestAlternative = sortedProviders[sortedProviders.length - 1];

      if (mostExpensive[1] > cheapestAlternative[1] * 2) {
        recommendations.push({
          type: 'provider_switch',
          message: `Consider switching from ${mostExpensive[0]} to ${cheapestAlternative[0]} for cost savings`,
          potentialSavings: mostExpensive[1] - cheapestAlternative[1],
        });
      }
    }

    // Check for high usage patterns
    const recentUsage = this.usageData.filter((record) => {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      return record.timestamp >= oneHourAgo;
    });

    if (recentUsage.length > 100) {
      recommendations.push({
        type: 'usage_optimization',
        message: 'High usage detected. Consider implementing request batching or caching.',
        potentialSavings: recentUsage.length * 0.001, // Estimated savings
      });
    }

    return {
      totalCost,
      costByProvider,
      costByModel,
      projectedMonthlyCost,
      costTrend,
      costEfficiencyScore,
      recommendations,
    };
  }

  // Utility methods
  private getTimeRangeCutoff(timeRange: 'hour' | 'day' | 'week' | 'month'): Date {
    const now = new Date();

    switch (timeRange) {
      case 'hour':
        return new Date(now.getTime() - 60 * 60 * 1000);
      case 'day':
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
      case 'week':
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      case 'month':
        return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      default:
        return new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
  }

  private getHoursInRange(timeRange: 'hour' | 'day' | 'week' | 'month'): number {
    switch (timeRange) {
      case 'hour':
        return 1;
      case 'day':
        return 24;
      case 'week':
        return 7 * 24;
      case 'month':
        return 30 * 24;
      default:
        return 24;
    }
  }

  // Export data
  exportAnalytics(): string {
    const data = {
      usageData: this.usageData,
      sessionsData: this.sessionsData,
      exportedAt: new Date(),
      metrics: this.getUsageMetrics('month'),
      patterns: this.getUsagePatterns(),
      costAnalysis: this.getCostAnalysis(),
    };

    return JSON.stringify(data, null, 2);
  }

  // Clear data
  clearData(): void {
    this.usageData = [];
    this.sessionsData = [];
    this.initializeSession();
    this.saveData();

    logAI('AI analytics data cleared');
  }

  // Get real-time statistics
  getRealTimeStats(): {
    activeSession: boolean;
    sessionDuration: number;
    sessionRequests: number;
    sessionCost: number;
    recentRequests: number;
    recentErrors: number;
    currentProvider: string | null;
  } {
    const session = this.currentSession;
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

    const recentRequests = this.usageData.filter((record) => record.timestamp >= fiveMinutesAgo);
    const recentErrors = recentRequests.filter((record) => !record.success).length;

    const currentProvider = recentRequests.length > 0 ? recentRequests[recentRequests.length - 1].provider : null;

    return {
      activeSession: !!session,
      sessionDuration: session ? now.getTime() - session.startTime.getTime() : 0,
      sessionRequests: session ? session.requestCount : 0,
      sessionCost: session ? session.totalCost : 0,
      recentRequests: recentRequests.length,
      recentErrors,
      currentProvider,
    };
  }
}

// Export singleton instance
export const aiAnalyticsService = AIAnalyticsService.getInstance();

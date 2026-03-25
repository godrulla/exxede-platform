// Connection utilities for Exxede.diy
import { logNetwork } from '~/lib/services/logService';

export interface ConnectionStatus {
  connected: boolean;
  latency?: number;
  error?: string;
}

export async function checkConnection(): Promise<ConnectionStatus> {
  try {
    const startTime = Date.now();

    // Try to fetch a simple endpoint to test connectivity
    const response = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-cache',
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    const latency = Date.now() - startTime;
    const connected = response.ok;

    logNetwork('Connection check completed', {
      connected,
      latency,
      status: response.status,
    });

    return {
      connected,
      latency,
      error: connected ? undefined : `HTTP ${response.status}`,
    };
  } catch (error) {
    logNetwork('Connection check failed', { error });

    return {
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown connection error',
    };
  }
}

export async function testLatency(): Promise<number> {
  try {
    const startTime = Date.now();
    await fetch('/api/health', {
      method: 'HEAD',
      cache: 'no-cache',
      signal: AbortSignal.timeout(3000),
    });

    return Date.now() - startTime;
  } catch {
    return -1; // Indicates connection failure
  }
}

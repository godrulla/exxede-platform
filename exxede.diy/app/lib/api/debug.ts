// Debug API stub for Exxede.diy

export interface DebugInfo {
  systemInfo: {
    platform: string;
    memory: number;
    cpu: string;
  };
  webContainerInfo: {
    status: string;
    version: string;
  };
  environmentInfo: {
    nodeVersion: string;
    npmVersion: string;
  };
}

// Get debug information
export async function getDebugInfo(): Promise<DebugInfo> {
  return {
    systemInfo: {
      platform: navigator.platform,
      memory: (performance as any).memory?.totalJSHeapSize || 0,
      cpu: 'Unknown',
    },
    webContainerInfo: {
      status: 'active',
      version: '1.0.0',
    },
    environmentInfo: {
      nodeVersion: '18.0.0',
      npmVersion: '8.0.0',
    },
  };
}

// Export debug data as JSON
export function exportDebugData(data: DebugInfo): string {
  return JSON.stringify(data, null, 2);
}

// Get current webcontainer status
export function getWebContainerStatus(): string {
  return 'ready';
}

// Log debug information
export function logDebugInfo(info: string): void {
  console.log('[DEBUG]', info);
}

// Debug issue interface
export interface DebugIssue {
  id: string;
  type: 'warning' | 'error';
  message: string;
  timestamp: Date;
  acknowledged: boolean;
}

// Get debug status
export function getDebugStatus(): { warnings: DebugIssue[]; errors: DebugIssue[] } {
  return {
    warnings: [],
    errors: []
  };
}

// Acknowledge warning
export function acknowledgeWarning(warningId: string): void {
  console.log('Acknowledged warning:', warningId);
}

// Acknowledge error
export function acknowledgeError(errorId: string): void {
  console.log('Acknowledged error:', errorId);
}
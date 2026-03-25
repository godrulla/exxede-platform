// Terminal Types for Exxede.diy

export interface Terminal {
  id: string;
  name: string;
  path: string;
  shell: string;
  status: TerminalStatus;
  pid?: number;

  // Process information
  process?: TerminalProcess;

  // Terminal configuration
  config: TerminalConfig;

  // Session information
  session: TerminalSession;

  // I/O handling
  input: TerminalInput;
  output: TerminalOutput;

  // History and state
  history: TerminalHistory;
  state: TerminalState;

  // Metadata
  createdAt: Date;
  lastActivity: Date;
  isActive: boolean;
}

export type TerminalStatus = 'initializing' | 'ready' | 'running' | 'paused' | 'error' | 'closed' | 'destroyed';

export interface TerminalProcess {
  pid: number;
  command: string;
  args: string[];
  cwd: string;
  env: Record<string, string>;
  exitCode?: number;
  signal?: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
}

export interface TerminalConfig {
  // Appearance
  theme: TerminalTheme;
  fontSize: number;
  fontFamily: string;
  lineHeight: number;
  letterSpacing: number;

  // Behavior
  cursorBlink: boolean;
  cursorStyle: 'block' | 'underline' | 'bar';
  scrollback: number;
  allowTransparency: boolean;

  // Shell settings
  shell: string;
  shellArgs: string[];
  initialCommand?: string;

  // Environment
  env: Record<string, string>;
  cwd: string;

  // Features
  allowInput: boolean;
  allowPaste: boolean;
  allowCopy: boolean;
  enableLinks: boolean;
  enableImages: boolean;

  // Performance
  rendererType: 'canvas' | 'dom' | 'webgl';
  disableStdin: boolean;

  // Logging
  logLevel: 'none' | 'error' | 'warn' | 'info' | 'debug';
  logToFile: boolean;
  logFilePath?: string;
}

export interface TerminalTheme {
  background: string;
  foreground: string;
  cursor: string;
  cursorAccent: string;
  selection: string;

  // ANSI colors (0-15)
  black: string;
  red: string;
  green: string;
  yellow: string;
  blue: string;
  magenta: string;
  cyan: string;
  white: string;
  brightBlack: string;
  brightRed: string;
  brightGreen: string;
  brightYellow: string;
  brightBlue: string;
  brightMagenta: string;
  brightCyan: string;
  brightWhite: string;

  // Extended colors
  ansi: string[];
}

export interface TerminalSession {
  id: string;
  userId?: string;
  containerId?: string;
  projectId?: string;

  // Session state
  isConnected: boolean;
  lastPing: Date;
  reconnectAttempts: number;
  maxReconnectAttempts: number;

  // Authentication
  authenticated: boolean;
  permissions: TerminalPermissions;

  // Sharing
  isShared: boolean;
  shareId?: string;
  shareExpires?: Date;
  collaborators: TerminalCollaborator[];
}

export interface TerminalPermissions {
  canExecute: boolean;
  canRead: boolean;
  canWrite: boolean;
  canFileAccess: boolean;
  canNetworkAccess: boolean;
  allowedCommands?: string[];
  blockedCommands?: string[];
  maxExecutionTime?: number;
  maxMemoryUsage?: number;
}

export interface TerminalCollaborator {
  userId: string;
  name: string;
  avatar?: string;
  permissions: TerminalPermissions;
  joinedAt: Date;
  isActive: boolean;
  cursor?: {
    line: number;
    column: number;
  };
}

export interface TerminalInput {
  buffer: string;
  position: number;
  selection?: {
    start: number;
    end: number;
  };

  // Input history
  commandHistory: string[];
  historyPosition: number;

  // Auto-completion
  completions: TerminalCompletion[];
  activeCompletion?: number;

  // Input modes
  mode: 'normal' | 'vi' | 'emacs';

  // Special states
  isPassword: boolean;
  isInteractive: boolean;
  prompt: string;
}

export interface TerminalCompletion {
  text: string;
  description?: string;
  type: 'command' | 'file' | 'directory' | 'variable' | 'option';
  insertText: string;
  filterText: string;
  sortText?: string;
}

export interface TerminalOutput {
  buffer: TerminalOutputLine[];
  totalLines: number;
  visibleLines: number;
  scrollPosition: number;

  // Output processing
  encoding: 'utf8' | 'latin1' | 'base64';
  stripAnsi: boolean;
  parseAnsi: boolean;

  // Streaming
  isStreaming: boolean;
  streamBuffer: string;
  lastUpdate: Date;
}

export interface TerminalOutputLine {
  id: string;
  content: string;
  timestamp: Date;
  type: 'stdout' | 'stderr' | 'stdin' | 'system';

  // Formatting
  ansiCodes?: AnsiCode[];
  formatted?: boolean;

  // Metadata
  command?: string;
  exitCode?: number;
  duration?: number;

  // Links and references
  links?: TerminalLink[];
  fileReferences?: FileReference[];
}

export interface AnsiCode {
  type: 'color' | 'style' | 'cursor' | 'clear';
  code: number;
  parameter?: string;
  position: number;
}

export interface TerminalLink {
  text: string;
  url: string;
  start: number;
  end: number;
  type: 'url' | 'file' | 'line' | 'command';
}

export interface FileReference {
  path: string;
  line?: number;
  column?: number;
  start: number;
  end: number;
}

export interface TerminalHistory {
  commands: TerminalCommand[];
  sessions: TerminalHistorySession[];

  // Search
  searchResults?: TerminalSearchResult[];
  searchQuery?: string;

  // Statistics
  totalCommands: number;
  totalSessions: number;
  averageSessionLength: number;
  mostUsedCommands: Record<string, number>;
}

export interface TerminalCommand {
  id: string;
  command: string;
  args: string[];
  cwd: string;
  timestamp: Date;
  duration: number;
  exitCode: number;
  output: string;
  error?: string;

  // Metadata
  userId?: string;
  sessionId: string;
  terminalId: string;

  // Context
  environment: Record<string, string>;
  beforeState?: TerminalState;
  afterState?: TerminalState;
}

export interface TerminalHistorySession {
  id: string;
  startTime: Date;
  endTime?: Date;
  duration?: number;
  commandCount: number;
  userId?: string;
  terminalId: string;
  projectId?: string;
}

export interface TerminalSearchResult {
  command: TerminalCommand;
  matches: Array<{
    type: 'command' | 'output' | 'error';
    text: string;
    start: number;
    end: number;
  }>;
  score: number;
}

export interface TerminalState {
  // Current working directory
  cwd: string;

  // Environment variables
  env: Record<string, string>;

  // Shell state
  shell: string;
  shellLevel: number;

  // Process state
  runningProcesses: TerminalProcess[];
  backgroundJobs: TerminalJob[];

  // Terminal state
  cols: number;
  rows: number;
  cursor: {
    x: number;
    y: number;
  };

  // Git information (if in git repo)
  git?: {
    branch: string;
    status: 'clean' | 'dirty';
    ahead: number;
    behind: number;
    staged: number;
    unstaged: number;
    untracked: number;
  };

  // Node.js information (if in Node project)
  node?: {
    version: string;
    packageManager: 'npm' | 'yarn' | 'pnpm' | 'bun';
    hasPackageJson: boolean;
    hasNodeModules: boolean;
  };
}

export interface TerminalJob {
  id: string;
  pid: number;
  command: string;
  status: 'running' | 'stopped' | 'done';
  startTime: Date;
  endTime?: Date;
}

// Terminal Events
export interface TerminalEvent {
  type: TerminalEventType;
  terminalId: string;
  timestamp: Date;
  data?: any;
}

export type TerminalEventType =
  | 'created'
  | 'destroyed'
  | 'connected'
  | 'disconnected'
  | 'input'
  | 'output'
  | 'error'
  | 'resize'
  | 'titleChanged'
  | 'cwdChanged'
  | 'commandStarted'
  | 'commandFinished'
  | 'processSpawned'
  | 'processExited'
  | 'shellChanged';

// Terminal Management
export interface TerminalManager {
  terminals: Map<string, Terminal>;
  activeTerminal?: string;

  // Methods
  create(config: Partial<TerminalConfig>): Promise<Terminal>;
  destroy(terminalId: string): Promise<void>;
  connect(terminalId: string): Promise<void>;
  disconnect(terminalId: string): Promise<void>;
  sendInput(terminalId: string, data: string): Promise<void>;
  resize(terminalId: string, cols: number, rows: number): Promise<void>;
  clear(terminalId: string): Promise<void>;

  // Event handling
  on(event: TerminalEventType, handler: (event: TerminalEvent) => void): void;
  off(event: TerminalEventType, handler: (event: TerminalEvent) => void): void;
  emit(event: TerminalEvent): void;
}

// Terminal Operations
export interface TerminalOperation {
  id: string;
  type: 'command' | 'input' | 'paste' | 'clear' | 'kill';
  terminalId: string;
  userId?: string;
  timestamp: Date;

  // Operation details
  command?: string;
  input?: string;
  target?: string;

  // Results
  success: boolean;
  error?: string;
  duration: number;
  output?: string;
}

// Terminal Analytics
export interface TerminalAnalytics {
  terminalId: string;

  // Usage statistics
  totalSessions: number;
  totalCommands: number;
  totalTime: number;
  averageSessionLength: number;

  // Command statistics
  mostUsedCommands: Array<{
    command: string;
    count: number;
    averageDuration: number;
    successRate: number;
  }>;

  // Error analysis
  errorRate: number;
  commonErrors: Array<{
    error: string;
    count: number;
    commands: string[];
  }>;

  // Performance metrics
  averageResponseTime: number;
  memoryUsage: number;
  cpuUsage: number;

  // User behavior
  peakUsageHours: number[];
  preferredShell: string;
  customizationLevel: number;
}

// Type Guards
export function isValidTerminal(terminal: any): terminal is Terminal {
  return (
    typeof terminal === 'object' &&
    typeof terminal.id === 'string' &&
    typeof terminal.name === 'string' &&
    typeof terminal.status === 'string' &&
    typeof terminal.config === 'object'
  );
}

export function isValidTerminalConfig(config: any): config is TerminalConfig {
  return (
    typeof config === 'object' &&
    typeof config.shell === 'string' &&
    typeof config.fontSize === 'number' &&
    typeof config.theme === 'object'
  );
}

// Utility Functions
export function createDefaultTerminalConfig(): TerminalConfig {
  return {
    theme: createDefaultTheme(),
    fontSize: 14,
    fontFamily: 'Menlo, Monaco, "Courier New", monospace',
    lineHeight: 1.2,
    letterSpacing: 0,
    cursorBlink: true,
    cursorStyle: 'block',
    scrollback: 1000,
    allowTransparency: false,
    shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/bash',
    shellArgs: [],
    env: {},
    cwd: '/',
    allowInput: true,
    allowPaste: true,
    allowCopy: true,
    enableLinks: true,
    enableImages: false,
    rendererType: 'canvas',
    disableStdin: false,
    logLevel: 'warn',
    logToFile: false,
  };
}

export function createDefaultTheme(): TerminalTheme {
  return {
    background: '#1e1e1e',
    foreground: '#d4d4d4',
    cursor: '#d4d4d4',
    cursorAccent: '#1e1e1e',
    selection: '#264f78',
    black: '#000000',
    red: '#cd3131',
    green: '#0dbc79',
    yellow: '#e5e510',
    blue: '#2472c8',
    magenta: '#bc3fbc',
    cyan: '#11a8cd',
    white: '#e5e5e5',
    brightBlack: '#666666',
    brightRed: '#f14c4c',
    brightGreen: '#23d18b',
    brightYellow: '#f5f543',
    brightBlue: '#3b8eea',
    brightMagenta: '#d670d6',
    brightCyan: '#29b8db',
    brightWhite: '#e5e5e5',
    ansi: [],
  };
}

export function parseAnsiEscapeSequence(data: string): AnsiCode[] {
  const codes: AnsiCode[] = [];
  const ansiRegex = /\x1b\[([0-9;]*)([a-zA-Z])/g;
  let match;

  while ((match = ansiRegex.exec(data)) !== null) {
    const [fullMatch, parameters, command] = match;
    const position = match.index;

    codes.push({
      type: getAnsiType(command),
      code: parseInt(parameters) || 0,
      parameter: parameters,
      position,
    });
  }

  return codes;
}

function getAnsiType(command: string): AnsiCode['type'] {
  switch (command.toLowerCase()) {
    case 'm':
      return 'color';
    case 'h':
    case 'a':
    case 'b':
    case 'c':
    case 'd':
      return 'cursor';
    case 'j':
    case 'k':
      return 'clear';
    default:
      return 'style';
  }
}

// Constants
export const DEFAULT_TERMINAL_SHELLS = {
  windows: ['cmd.exe', 'powershell.exe', 'pwsh.exe', 'bash.exe'],
  macos: ['/bin/bash', '/bin/zsh', '/bin/sh'],
  linux: ['/bin/bash', '/bin/zsh', '/bin/sh', '/bin/fish'],
} as const;

export const TERMINAL_COLORS = {
  black: 0,
  red: 1,
  green: 2,
  yellow: 3,
  blue: 4,
  magenta: 5,
  cyan: 6,
  white: 7,
  brightBlack: 8,
  brightRed: 9,
  brightGreen: 10,
  brightYellow: 11,
  brightBlue: 12,
  brightMagenta: 13,
  brightCyan: 14,
  brightWhite: 15,
} as const;

export const TERMINAL_CURSOR_STYLES = ['block', 'underline', 'bar'] as const;

export const TERMINAL_RENDERER_TYPES = ['canvas', 'dom', 'webgl'] as const;

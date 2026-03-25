// Terminal types for Exxede.diy

export interface TerminalCommand {
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
}

export interface TerminalOutput {
  type: 'stdout' | 'stderr';
  data: string;
  timestamp: Date;
}

export interface TerminalSession {
  id: string;
  title: string;
  cwd: string;
  active: boolean;
  history: TerminalCommand[];
  output: TerminalOutput[];
  createdAt: Date;
}

export interface TerminalOptions {
  theme?: 'dark' | 'light';
  fontSize?: number;
  fontFamily?: string;
  cursorBlink?: boolean;
  rows?: number;
  cols?: number;
  scrollback?: number;
}

export interface TerminalProcess {
  pid: number;
  command: string;
  args: string[];
  status: 'running' | 'completed' | 'failed' | 'killed';
  exitCode?: number;
  startTime: Date;
  endTime?: Date;
}

export type TerminalTheme = {
  foreground: string;
  background: string;
  cursor: string;
  selection: string;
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
};

// Legacy interface for compatibility with existing components
export interface ITerminal {
  write(data: string): void;
  writeln(data: string): void;
  clear(): void;
  focus(): void;
  cols: number;
  rows: number;
  onData?(callback: (data: string) => void): void;
  onResize?(callback: (size: { cols: number; rows: number }) => void): void;
  input?(data: string): void;
}

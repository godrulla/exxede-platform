import { atom } from 'nanostores';

// Settings Store for Exxede.diy
export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  language: 'es' | 'en';
  aiProvider: string;
  autoSave: boolean;
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
  minimap: boolean;
  lineNumbers: boolean;
  debugMode: boolean;
  showTerminal: boolean;
  showFileTree: boolean;
  enableGitIntegration: boolean;
  enableAIAssistant: boolean;
  aiTemperature: number;
  aiMaxTokens: number;
  enableNotifications: boolean;
  enableHotReload: boolean;
  enableTypeChecking: boolean;
  enableLinting: boolean;
}

export interface Shortcuts {
  [key: string]: string;
}

// Default settings
const defaultSettings: AppSettings = {
  theme: 'dark',
  language: 'es', // Spanish-first
  aiProvider: 'anthropic',
  autoSave: true,
  fontSize: 14,
  tabSize: 2,
  wordWrap: true,
  minimap: true,
  lineNumbers: true,
  debugMode: false,
  showTerminal: true,
  showFileTree: true,
  enableGitIntegration: true,
  enableAIAssistant: true,
  aiTemperature: 0.7,
  aiMaxTokens: 4000,
  enableNotifications: true,
  enableHotReload: true,
  enableTypeChecking: true,
  enableLinting: true,
};

// Default shortcuts
const defaultShortcuts: Shortcuts = {
  save: 'Ctrl+S',
  openFile: 'Ctrl+O',
  newFile: 'Ctrl+N',
  toggleTerminal: 'Ctrl+`',
  toggleFileTree: 'Ctrl+B',
  quickOpen: 'Ctrl+P',
  commandPalette: 'Ctrl+Shift+P',
  formatDocument: 'Shift+Alt+F',
  toggleComment: 'Ctrl+/',
  duplicateLine: 'Shift+Alt+Down',
  deleteLine: 'Ctrl+Shift+K',
  find: 'Ctrl+F',
  replace: 'Ctrl+H',
  goToLine: 'Ctrl+G',
  selectAll: 'Ctrl+A',
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Y',
  copy: 'Ctrl+C',
  cut: 'Ctrl+X',
  paste: 'Ctrl+V',
};

// Store atoms
export const settingsStore = atom<AppSettings>(defaultSettings);
export const shortcutsStore = atom<Shortcuts>(defaultShortcuts);

// Load settings from localStorage
export function loadSettings(): AppSettings {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('exxede_settings');

      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...defaultSettings, ...parsed };
      }
    } catch (error) {
      console.warn('Failed to load settings from localStorage:', error);
    }
  }

  return defaultSettings;
}

// Save settings to localStorage
export function saveSettings(settings: AppSettings): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('exxede_settings', JSON.stringify(settings));
      settingsStore.set(settings);
    } catch (error) {
      console.warn('Failed to save settings to localStorage:', error);
    }
  }
}

// Load shortcuts from localStorage
export function loadShortcuts(): Shortcuts {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('exxede_shortcuts');

      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...defaultShortcuts, ...parsed };
      }
    } catch (error) {
      console.warn('Failed to load shortcuts from localStorage:', error);
    }
  }

  return defaultShortcuts;
}

// Save shortcuts to localStorage
export function saveShortcuts(shortcuts: Shortcuts): void {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('exxede_shortcuts', JSON.stringify(shortcuts));
      shortcutsStore.set(shortcuts);
    } catch (error) {
      console.warn('Failed to save shortcuts to localStorage:', error);
    }
  }
}

// Update a specific setting
export function updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]): void {
  const current = settingsStore.get();
  const updated = { ...current, [key]: value };
  saveSettings(updated);
}

// Update a specific shortcut
export function updateShortcut(action: string, shortcut: string): void {
  const current = shortcutsStore.get();
  const updated = { ...current, [action]: shortcut };
  saveShortcuts(updated);
}

// Reset settings to defaults
export function resetSettings(): void {
  saveSettings(defaultSettings);
}

// Reset shortcuts to defaults
export function resetShortcuts(): void {
  saveShortcuts(defaultShortcuts);
}

// Initialize stores with saved values
export function initializeSettings(): void {
  settingsStore.set(loadSettings());
  shortcutsStore.set(loadShortcuts());
}

// Export for backward compatibility
export { settingsStore as settings };
export { shortcutsStore as shortcuts };

// Additional exports for compatibility
export const isDebugMode = atom<boolean>(false);
export const isEventLogsEnabled = atom<boolean>(true);
export const promptStore = atom<string>('');
export const providersStore = atom<Record<string, any>>({});
export const latestBranchStore = atom<string>('main');
export const autoSelectStarterTemplate = atom<boolean>(false);
export const enableContextOptimizationStore = atom<boolean>(true);
export const tabConfigurationStore = atom<Record<string, any>>({});

// Tab configuration functions
export function updateTabConfiguration(config: Record<string, any>): void {
  tabConfigurationStore.set({ ...tabConfigurationStore.get(), ...config });
}

export function resetTabConfiguration(): void {
  tabConfigurationStore.set({});
}

// Provider settings functions
export function updateProviderSettings(provider: string, settings: any): void {
  const current = providersStore.get();
  providersStore.set({ ...current, [provider]: settings });
}

// Additional settings functions
export function updateLatestBranch(branch: string): void {
  latestBranchStore.set(branch);
}

export function updateAutoSelectTemplate(enabled: boolean): void {
  autoSelectStarterTemplate.set(enabled);
}

export function updateContextOptimization(enabled: boolean): void {
  enableContextOptimizationStore.set(enabled);
}

export function updateEventLogs(enabled: boolean): void {
  isEventLogsEnabled.set(enabled);
}

export function updatePromptId(promptId: string): void {
  promptStore.set(promptId);
}

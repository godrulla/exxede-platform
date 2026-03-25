import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  Monitor,
  Moon,
  Sun,
  Globe,
  Zap,
  Code,
  Terminal,
  Eye,
  Keyboard,
  Bell,
  RefreshCw,
  GitBranch,
  Bot,
  Save,
  RotateCcw,
  Check,
} from 'lucide-react';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { settingsStore, loadSettings, saveSettings, resetSettings, type AppSettings } from '~/lib/stores/settings';
import { useStore } from '@nanostores/react';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { t, language, changeLanguage } = useLanguage();
  const currentSettings = useStore(settingsStore);
  const [settings, setSettings] = useState<AppSettings>(currentSettings);
  const [hasChanges, setHasChanges] = useState(false);
  const [activeTab, setActiveTab] = useState('appearance');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  useEffect(() => {
    if (isOpen) {
      const loadedSettings = loadSettings();
      setSettings(loadedSettings);
      setHasChanges(false);
      setSaveStatus('idle');
    }
  }, [isOpen]);

  const handleChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
    setSaveStatus('idle');

    // Apply language change immediately
    if (key === 'language' && typeof value === 'string') {
      changeLanguage(value as 'es' | 'en');
    }

    // Apply theme change immediately
    if (key === 'theme' && typeof value === 'string') {
      applyTheme(value as 'light' | 'dark' | 'system');
    }
  };

  const applyTheme = (theme: 'light' | 'dark' | 'system') => {
    const root = document.documentElement;
    
    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    } else {
      root.classList.toggle('dark', theme === 'dark');
    }
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    
    try {
      saveSettings(settings);
      
      // Apply all settings immediately
      applyTheme(settings.theme);
      
      // Show success feedback
      setSaveStatus('saved');
      setHasChanges(false);
      
      // Reset status after 2 seconds
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveStatus('idle');
    }
  };

  const handleReset = () => {
    resetSettings();
    const defaultSettings = loadSettings();
    setSettings(defaultSettings);
    setHasChanges(false);
    setSaveStatus('idle');
    
    // Apply reset settings immediately
    applyTheme(defaultSettings.theme);
    changeLanguage(defaultSettings.language);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-purple-600 to-blue-600 p-6 text-white">
          <button onClick={onClose} className="absolute right-4 top-4 text-white/80 hover:text-white transition-colors">
            <X size={24} />
          </button>

          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Monitor size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold">{t('settings.title')}</h2>
              <p className="text-purple-100">{t('settings.subtitle')}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex h-[calc(90vh-120px)]">
          {/* Sidebar */}
          <div className="w-64 border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 overflow-y-auto">
            <div className="p-4 space-y-2">
              {[
                { id: 'appearance', icon: Monitor, label: t('settings.appearance') },
                { id: 'editor', icon: Code, label: t('settings.editor') },
                { id: 'terminal', icon: Terminal, label: t('settings.terminal') },
                { id: 'ai', icon: Bot, label: t('settings.ai') },
                { id: 'notifications', icon: Bell, label: t('settings.notifications') },
                { id: 'advanced', icon: GitBranch, label: t('settings.advanced') },
              ].map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-left rounded-lg transition-colors ${
                    activeTab === id
                      ? 'bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6">
              {/* Appearance Tab */}
              {activeTab === 'appearance' && (
                <section>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Monitor size={20} />
                    {t('settings.appearance')}
                  </h3>

                  <div className="space-y-4">
                    {/* Theme */}
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.theme')}
                      </label>
                      <select
                        value={settings.theme}
                        onChange={(e) => handleChange('theme', e.target.value as 'light' | 'dark' | 'system')}
                        className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      >
                        <option value="light">{t('settings.light')}</option>
                        <option value="dark">{t('settings.dark')}</option>
                        <option value="system">{t('settings.system')}</option>
                      </select>
                    </div>

                    {/* Language */}
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.language')}
                      </label>
                      <select
                        value={settings.language}
                        onChange={(e) => handleChange('language', e.target.value as 'es' | 'en')}
                        className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      >
                        <option value="es">Español</option>
                        <option value="en">English</option>
                      </select>
                    </div>
                  </div>
                </section>
              )}

              {/* Editor Tab */}
              {activeTab === 'editor' && (
                <section>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Code size={20} />
                    {t('settings.editor')}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.fontSize')}
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">{settings.fontSize}px</span>
                        <input
                          type="range"
                          min="12"
                          max="24"
                          value={settings.fontSize}
                          onChange={(e) => handleChange('fontSize', parseInt(e.target.value))}
                          className="w-24"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.tabSize')}
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">{settings.tabSize}</span>
                        <input
                          type="range"
                          min="2"
                          max="8"
                          value={settings.tabSize}
                          onChange={(e) => handleChange('tabSize', parseInt(e.target.value))}
                          className="w-24"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.wordWrap')}
                      </label>
                      <button
                        onClick={() => handleChange('wordWrap', !settings.wordWrap)}
                        className={`w-12 h-6 rounded-full relative transition-colors ${
                          settings.wordWrap ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <div
                          className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                            settings.wordWrap ? 'translate-x-6' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.lineNumbers')}
                      </label>
                      <button
                        onClick={() => handleChange('lineNumbers', !settings.lineNumbers)}
                        className={`w-12 h-6 rounded-full relative transition-colors ${
                          settings.lineNumbers ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-600'
                        }`}
                      >
                        <div
                          className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                            settings.lineNumbers ? 'translate-x-6' : 'translate-x-0.5'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* AI Tab */}
              {activeTab === 'ai' && (
                <section>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Bot size={20} />
                    {t('settings.ai')}
                  </h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.aiProvider')}
                      </label>
                      <select
                        value={settings.aiProvider}
                        onChange={(e) => handleChange('aiProvider', e.target.value)}
                        className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      >
                        <option value="anthropic">Anthropic (Claude)</option>
                        <option value="openai">OpenAI (GPT)</option>
                        <option value="google">Google (Gemini)</option>
                        <option value="groq">Groq</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.aiTemperature')}
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">{settings.aiTemperature}</span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={settings.aiTemperature}
                          onChange={(e) => handleChange('aiTemperature', parseFloat(e.target.value))}
                          className="w-24"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {t('settings.maxTokens')}
                      </label>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">{settings.aiMaxTokens}</span>
                        <input
                          type="range"
                          min="1000"
                          max="8000"
                          step="1000"
                          value={settings.aiMaxTokens}
                          onChange={(e) => handleChange('aiMaxTokens', parseInt(e.target.value))}
                          className="w-24"
                        />
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Advanced Tab */}
              {activeTab === 'advanced' && (
                <section>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <GitBranch size={20} />
                    {t('settings.advanced')}
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                      { key: 'autoSave', label: t('settings.autoSave') },
                      { key: 'enableGitIntegration', label: t('settings.gitIntegration') },
                      { key: 'enableHotReload', label: t('settings.hotReload') },
                      { key: 'enableTypeChecking', label: t('settings.typeChecking') },
                      { key: 'enableLinting', label: t('settings.linting') },
                      { key: 'enableNotifications', label: t('settings.notifications') },
                    ].map(({ key, label }) => (
                      <div key={key} className="flex items-center justify-between">
                        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
                        <button
                          onClick={() => handleChange(key as keyof AppSettings, !settings[key as keyof AppSettings])}
                          className={`w-12 h-6 rounded-full relative transition-colors ${
                            settings[key as keyof AppSettings] ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-600'
                          }`}
                        >
                          <div
                            className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                              settings[key as keyof AppSettings] ? 'translate-x-6' : 'translate-x-0.5'
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
            >
              <RotateCcw size={16} />
              {t('settings.reset')}
            </button>

            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handleSave}
                disabled={!hasChanges || saveStatus === 'saving'}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saveStatus === 'saving' ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    {language === 'es' ? 'Guardando...' : 'Saving...'}
                  </>
                ) : saveStatus === 'saved' ? (
                  <>
                    <Check size={16} />
                    {language === 'es' ? 'Guardado' : 'Saved'}
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    {t('common.save')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

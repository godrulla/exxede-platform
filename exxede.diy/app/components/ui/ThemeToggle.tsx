import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ClientOnly } from './ClientOnly';
import { useTheme, useThemeAnimations } from '~/lib/hooks/useTheme';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type { ThemeMode } from '~/lib/theme/theme-system';

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'button' | 'dropdown' | 'spanish';
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  enableSpanishTheme?: boolean;
}

function ThemeToggleInner({ 
  className = '', 
  variant = 'icon', 
  showLabel = false, 
  size = 'md',
  enableSpanishTheme = false
}: ThemeToggleProps) {
  const { t } = useLanguage();
  const { 
    mode, 
    setMode, 
    toggleMode, 
    isSpanishTheme, 
    toggleSpanishTheme,
    getColor,
    announceChange 
  } = useTheme();
  const { getAnimationConfig, getHoverAnimation, getTapAnimation } = useThemeAnimations();
  const [isOpen, setIsOpen] = useState(false);

  const currentMode = mode;
  const modes: ThemeMode[] = ['light', 'dark', 'system'];

  const sizeClasses = {
    sm: 'w-4 h-4 p-1',
    md: 'w-5 h-5 p-2',
    lg: 'w-6 h-6 p-3',
  };

  const getThemeIcon = (mode: ThemeMode) => {
    switch (mode) {
      case 'light':
        return (
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
            <path
              d="M12 3V5M12 19V21M5 12H3M9.22 9.22L7.81 7.81M14.78 9.22L16.19 7.81M9.22 14.78L7.81 16.19M14.78 14.78L16.19 16.19M21 12H19M16 12C16 14.21 14.21 16 12 16C9.79 16 8 14.21 8 12C8 9.79 9.79 8 12 8C14.21 8 16 9.79 16 12Z"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      case 'dark':
        return (
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
            <path
              d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79Z"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      case 'system':
        return (
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
            <path
              d="M4 6H20M4 12H20M4 18H20"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9 18C9 16.3431 10.3431 15 12 15C13.6569 15 15 16.3431 15 18"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
    }
  };

  const getModeLabel = (mode: ThemeMode) => {
    switch (mode) {
      case 'light':
        return t('theme.light');
      case 'dark':
        return t('theme.dark');
      case 'system':
        return t('theme.system');
    }
  };

  const handleModeChange = (mode: ThemeMode) => {
    setMode(mode);
    setIsOpen(false);
  };

  const handleToggleMode = () => {
    toggleMode();
  };

  const handleSpanishThemeToggle = () => {
    toggleSpanishTheme();
    announceChange(
      isSpanishTheme 
        ? t('theme.spanish_theme_disabled') 
        : t('theme.spanish_theme_enabled')
    );
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Spanish theme variant with cultural colors
  if (variant === 'spanish') {
    return (
      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleMode}
          className={`${sizeClasses[size]} rounded-lg transition-colors hover:bg-[var(--theme-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-focusRing)] focus:ring-offset-2 ${className}`}
          aria-label={`${t('theme.current')}: ${getModeLabel(currentMode)}. ${t('theme.click_to_change')}`}
          title={`${t('theme.current')}: ${getModeLabel(currentMode)}`}
        >
          <motion.div
            {...getAnimationConfig('scale')}
            whileHover={getHoverAnimation()}
            whileTap={getTapAnimation()}
            className="w-full h-full text-[var(--theme-foreground)]"
          >
            {getThemeIcon(currentMode)}
          </motion.div>
        </button>
        
        {enableSpanishTheme && (
          <button
            onClick={handleSpanishThemeToggle}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--theme-focusRing)] focus:ring-offset-2 ${
              isSpanishTheme
                ? 'bg-[#FF6B35] text-white shadow-lg transform scale-105'
                : 'bg-[var(--theme-muted)] text-[var(--theme-mutedForeground)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-accentForeground)]'
            }`}
            aria-label={isSpanishTheme ? t('theme.spanish_theme_enabled') : t('theme.spanish_theme_disabled')}
            title={isSpanishTheme ? t('theme.spanish_theme_enabled') : t('theme.spanish_theme_disabled')}
          >
            <motion.div
              initial={false}
              animate={isSpanishTheme ? { scale: [1, 1.1, 1] } : {}}
              transition={{ duration: 0.3 }}
              className="flex items-center gap-1"
            >
              <span>🇪🇸</span>
              <span>{isSpanishTheme ? 'ES' : 'EN'}</span>
            </motion.div>
          </button>
        )}
      </div>
    );
  }

  if (variant === 'dropdown') {
    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors hover:bg-[var(--theme-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-focusRing)] focus:ring-offset-2 ${className}`}
          aria-expanded={isOpen}
          aria-haspopup="true"
          aria-label={t('theme.toggle_menu')}
        >
          <motion.div 
            className={sizeClasses[size]} 
            whileHover={getHoverAnimation()}
            whileTap={getTapAnimation()}
          >
            {getThemeIcon(currentMode)}
          </motion.div>
          {showLabel && (
            <span className="text-sm font-medium text-[var(--theme-foreground)]">{getModeLabel(currentMode)}</span>
          )}
        </button>

        {isOpen && (
          <motion.div
            {...getAnimationConfig('slide')}
            className="absolute right-0 mt-2 w-48 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg shadow-lg z-50"
            role="menu"
            aria-orientation="vertical"
          >
            {modes.map((mode) => (
              <button
                key={mode}
                onClick={() => handleModeChange(mode)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-[var(--theme-muted)] focus:outline-none focus:bg-[var(--theme-muted)] transition-colors first:rounded-t-lg last:rounded-b-lg ${
                  currentMode === mode
                    ? 'bg-[var(--theme-accent)] text-[var(--theme-accentForeground)]'
                    : 'text-[var(--theme-foreground)]'
                }`}
                role="menuitem"
                aria-current={currentMode === mode ? 'true' : 'false'}
              >
                <div className="w-4 h-4">{getThemeIcon(mode)}</div>
                <span className="text-sm font-medium">{getModeLabel(mode)}</span>
                {currentMode === mode && <div className="ml-auto w-2 h-2 rounded-full bg-current" />}
              </button>
            ))}
          </motion.div>
        )}
      </div>
    );
  }

  if (variant === 'button') {
    return (
      <button
        onClick={handleToggleMode}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors hover:bg-[var(--theme-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-focusRing)] focus:ring-offset-2 ${className}`}
        aria-label={`${t('theme.current')}: ${getModeLabel(currentMode)}. ${t('theme.click_to_change')}`}
      >
        <motion.div
          className={sizeClasses[size]}
          whileHover={getHoverAnimation()}
          whileTap={getTapAnimation()}
          animate={{ rotate: currentMode === 'dark' ? 180 : 0 }}
          transition={{ duration: 0.3 }}
        >
          {getThemeIcon(currentMode)}
        </motion.div>
        {showLabel && (
          <span className="text-sm font-medium text-[var(--theme-foreground)]">{getModeLabel(currentMode)}</span>
        )}
      </button>
    );
  }

  // Default icon variant
  return (
    <button
      onClick={handleToggleMode}
      className={`${sizeClasses[size]} rounded-lg transition-colors hover:bg-[var(--theme-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-focusRing)] focus:ring-offset-2 ${className}`}
      aria-label={`${t('theme.current')}: ${getModeLabel(currentMode)}. ${t('theme.click_to_change')}`}
      title={`${t('theme.current')}: ${getModeLabel(currentMode)}`}
    >
      <motion.div
        initial={false}
        animate={{
          rotate: currentMode === 'dark' ? 180 : 0,
          scale: [1, 0.8, 1],
        }}
        transition={{ duration: 0.3 }}
        whileHover={getHoverAnimation()}
        whileTap={getTapAnimation()}
        className="w-full h-full text-[var(--theme-foreground)]"
      >
        {getThemeIcon(currentMode)}
      </motion.div>
    </button>
  );
}

export function ThemeToggle(props: ThemeToggleProps) {
  const sizeClasses = {
    sm: 'w-4 h-4 p-1',
    md: 'w-5 h-5 p-2',
    lg: 'w-6 h-6 p-3',
  };

  const size = props.size || 'md';

  return (
    <ClientOnly
      fallback={
        <button
          className={`${sizeClasses[size]} rounded-lg transition-colors hover:bg-[var(--theme-muted)] ${props.className}`}
        >
          <div className="w-full h-full text-[var(--theme-foreground)]">
            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
              <path
                d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79Z"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </button>
      }
    >
      <ThemeToggleInner {...props} />
    </ClientOnly>
  );
}

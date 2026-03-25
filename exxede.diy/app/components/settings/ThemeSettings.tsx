import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Sun,
  Moon,
  Monitor,
  Palette,
  Eye,
  Zap,
  Volume2,
  Type,
  Underline,
  Contrast,
  Accessibility,
  Check,
} from 'lucide-react';
import {
  type ThemeMode,
  type ContrastLevel,
  type AnimationPreference,
  getContrastRatio,
  isWCAGCompliant,
} from '~/lib/theme/theme-system';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { useTheme, useThemeAnimations, useThemeClasses } from '~/lib/hooks/useTheme';
import { ThemeToggle } from '~/components/ui/ThemeToggle';
import { ClientOnly } from '~/components/ui/ClientOnly';

interface ThemeSettingsProps {
  className?: string;
  variant?: 'full' | 'compact' | 'spanish';
  showAdvanced?: boolean;
}

function ThemeSettingsInner({ className = '', variant = 'full', showAdvanced = false }: ThemeSettingsProps) {
  const { t } = useLanguage();
  const {
    themeConfig,
    mode,
    contrast,
    accessibility,
    colors,
    setMode,
    setContrast,
    updateAccessibility,
    isSpanishTheme,
    toggleSpanishTheme,
    getSpanishOptimizedColors,
    announceChange
  } = useTheme();
  const { getAnimationConfig, getHoverAnimation, getTapAnimation } = useThemeAnimations();
  const { getThemeClass } = useThemeClasses();
  const [activeTab, setActiveTab] = useState<'appearance' | 'accessibility' | 'spanish'>('appearance');
  const [showColorPicker, setShowColorPicker] = useState(false);

  const spanishOptimizedColors = getSpanishOptimizedColors();

  const themeOptions: { mode: ThemeMode; icon: React.ReactNode; label: string }[] = [
    { mode: 'light', icon: <Sun size={20} />, label: t('theme.light') },
    { mode: 'dark', icon: <Moon size={20} />, label: t('theme.dark') },
    { mode: 'system', icon: <Monitor size={20} />, label: t('theme.system') },
  ];

  const contrastOptions: { level: ContrastLevel; label: string }[] = [
    { level: 'normal', label: t('theme.contrast_normal') },
    { level: 'high', label: t('theme.contrast_high') },
    { level: 'higher', label: t('theme.contrast_higher') },
  ];

  const animationOptions: { preference: AnimationPreference; label: string }[] = [
    { preference: 'full', label: t('theme.animation_full') },
    { preference: 'reduced', label: t('theme.animation_reduced') },
    { preference: 'none', label: t('theme.animation_none') },
  ];

  const handleThemeChange = (newMode: ThemeMode) => {
    setMode(newMode);
  };

  const handleContrastChange = (newContrast: ContrastLevel) => {
    setContrast(newContrast);
  };

  const handleAnimationChange = (animation: AnimationPreference) => {
    // Note: Animation preference needs to be added to the theme config
    announceChange(`${t('theme.animation')} ${t(`theme.animation_${animation}`)}`);
  };

  const handleSpanishThemeToggle = () => {
    toggleSpanishTheme();
    announceChange(
      isSpanishTheme 
        ? t('theme.spanish_theme_disabled') 
        : t('theme.spanish_theme_enabled')
    );
  };

  const AccessibilityToggle = ({
    id,
    label,
    description,
    checked,
    onChange,
    icon,
  }: {
    id: string;
    label: string;
    description: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
    icon: React.ReactNode;
  }) => (
    <motion.div 
      whileHover={getHoverAnimation()}
      className="flex items-start gap-3 p-3 rounded-lg border border-[var(--theme-border)] hover:border-[var(--theme-borderHover)] transition-colors"
    >
      <div className="flex-shrink-0 mt-1 text-[var(--theme-accent)]">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-3">
          <div>
            <label htmlFor={id} className="block text-sm font-medium text-[var(--theme-foreground)] cursor-pointer">
              {label}
            </label>
            <p className="text-xs text-[var(--theme-mutedForeground)] mt-1">{description}</p>
          </div>
          <motion.button
            id={id}
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            whileTap={getTapAnimation()}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--theme-focusRing)] focus:ring-offset-2 ${
              checked ? 'bg-[var(--theme-accent)]' : 'bg-[var(--theme-muted)]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                checked ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </motion.button>
        </div>
      </div>
    </motion.div>
  );

  const ContrastIndicator = ({ foreground, background }: { foreground: string; background: string }) => {
    const ratio = getContrastRatio(foreground, background);
    const isAA = isWCAGCompliant(foreground, background, 'AA');
    const isAAA = isWCAGCompliant(foreground, background, 'AAA');

    return (
      <div className="flex items-center gap-2 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: foreground }} />
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: background }} />
        </div>
        <span className="font-mono text-[var(--theme-mutedForeground)]">{ratio.toFixed(1)}:1</span>
        {isAAA && <span className="text-[var(--theme-success)] font-medium">AAA</span>}
        {isAA && !isAAA && <span className="text-[var(--theme-warning)] font-medium">AA</span>}
        {!isAA && <span className="text-[var(--theme-error)] font-medium">Fail</span>}
      </div>
    );
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-[var(--theme-foreground)]">{t('theme.appearance')}</h2>
          <p className="text-sm text-[var(--theme-mutedForeground)] mt-1">
            Personaliza la apariencia y accesibilidad de la aplicación
          </p>
        </div>
        <ThemeToggle variant="dropdown" showLabel size="md" />
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-[var(--theme-muted)] p-1 rounded-lg">
        <motion.button
          whileHover={getHoverAnimation()}
          whileTap={getTapAnimation()}
          onClick={() => setActiveTab('appearance')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'appearance'
              ? 'bg-[var(--theme-surface)] text-[var(--theme-foreground)] shadow-sm'
              : 'text-[var(--theme-mutedForeground)] hover:text-[var(--theme-foreground)]'
          }`}
        >
          <Palette size={16} />
          {t('theme.appearance')}
        </motion.button>
        <motion.button
          whileHover={getHoverAnimation()}
          whileTap={getTapAnimation()}
          onClick={() => setActiveTab('accessibility')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'accessibility'
              ? 'bg-[var(--theme-surface)] text-[var(--theme-foreground)] shadow-sm'
              : 'text-[var(--theme-mutedForeground)] hover:text-[var(--theme-foreground)]'
          }`}
        >
          <Accessibility size={16} />
          {t('theme.accessibility')}
        </motion.button>
        <motion.button
          whileHover={getHoverAnimation()}
          whileTap={getTapAnimation()}
          onClick={() => setActiveTab('spanish')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            activeTab === 'spanish'
              ? 'bg-[var(--theme-surface)] text-[var(--theme-foreground)] shadow-sm'
              : 'text-[var(--theme-mutedForeground)] hover:text-[var(--theme-foreground)]'
          }`}
        >
          <span className="text-sm">🇪🇸</span>
          {t('theme.spanish_theme')}
        </motion.button>
      </div>

      {/* Content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        {activeTab === 'appearance' && (
          <>
            {/* Theme Mode */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)]">Modo del tema</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {themeOptions.map(({ mode: optionMode, icon, label }) => (
                  <motion.button
                    key={optionMode}
                    whileHover={getHoverAnimation()}
                    whileTap={getTapAnimation()}
                    onClick={() => handleThemeChange(optionMode)}
                    className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-colors ${
                      mode === optionMode
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10'
                        : 'border-[var(--theme-border)] hover:border-[var(--theme-borderHover)]'
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 ${
                        mode === optionMode ? 'text-[var(--theme-accent)]' : 'text-[var(--theme-mutedForeground)]'
                      }`}
                    >
                      {icon}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-medium text-[var(--theme-foreground)]">{label}</div>
                    </div>
                    {mode === optionMode && <Check size={16} className="text-[var(--theme-accent)]" />}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Contrast */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)]">{t('theme.contrast')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {contrastOptions.map(({ level, label }) => (
                  <motion.button
                    key={level}
                    whileHover={getHoverAnimation()}
                    whileTap={getTapAnimation()}
                    onClick={() => handleContrastChange(level)}
                    className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-colors ${
                      contrast === level
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10'
                        : 'border-[var(--theme-border)] hover:border-[var(--theme-borderHover)]'
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 ${
                        contrast === level
                          ? 'text-[var(--theme-accent)]'
                          : 'text-[var(--theme-mutedForeground)]'
                      }`}
                    >
                      <Contrast size={20} />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-medium text-[var(--theme-foreground)]">{label}</div>
                    </div>
                    {contrast === level && <Check size={16} className="text-[var(--theme-accent)]" />}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Animation */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)]">{t('theme.animation')}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {animationOptions.map(({ preference, label }) => (
                  <motion.button
                    key={preference}
                    whileHover={getHoverAnimation()}
                    whileTap={getTapAnimation()}
                    onClick={() => handleAnimationChange(preference)}
                    className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-colors ${
                      accessibility.prefersReducedMotion
                        ? preference === 'reduced' || preference === 'none'
                          ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10'
                          : 'border-[var(--theme-border)] hover:border-[var(--theme-borderHover)]'
                        : preference === 'full'
                        ? 'border-[var(--theme-accent)] bg-[var(--theme-accent)]/10'
                        : 'border-[var(--theme-border)] hover:border-[var(--theme-borderHover)]'
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 ${
                        accessibility.prefersReducedMotion
                          ? preference === 'reduced' || preference === 'none'
                            ? 'text-[var(--theme-accent)]'
                            : 'text-[var(--theme-mutedForeground)]'
                          : preference === 'full'
                          ? 'text-[var(--theme-accent)]'
                          : 'text-[var(--theme-mutedForeground)]'
                      }`}
                    >
                      <Zap size={20} />
                    </div>
                    <div className="flex-1 text-left">
                      <div className="font-medium text-[var(--theme-foreground)]">{label}</div>
                    </div>
                    {((accessibility.prefersReducedMotion && (preference === 'reduced' || preference === 'none')) ||
                      (!accessibility.prefersReducedMotion && preference === 'full')) && (
                      <Check size={16} className="text-[var(--theme-accent)]" />
                    )}
                  </motion.button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'accessibility' && (
          <>
            {/* Accessibility Options */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)]">Opciones de accesibilidad</h3>

              <div className="space-y-3">
                <AccessibilityToggle
                  id="reduce-motion"
                  label={t('theme.reduce_motion')}
                  description="Reduce las animaciones y transiciones para una experiencia más cómoda"
                  checked={accessibility.prefersReducedMotion}
                  onChange={(checked) => updateAccessibility({ prefersReducedMotion: checked })}
                  icon={<Zap size={16} />}
                />

                <AccessibilityToggle
                  id="high-contrast"
                  label={t('theme.high_contrast')}
                  description="Aumenta el contraste para mejor visibilidad"
                  checked={accessibility.prefersHighContrast}
                  onChange={(checked) => updateAccessibility({ prefersHighContrast: checked })}
                  icon={<Contrast size={16} />}
                />

                <AccessibilityToggle
                  id="large-text"
                  label={t('theme.large_text')}
                  description="Aumenta el tamaño del texto para mejor legibilidad"
                  checked={accessibility.largeText}
                  onChange={(checked) => updateAccessibility({ largeText: checked })}
                  icon={<Type size={16} />}
                />

                <AccessibilityToggle
                  id="underline-links"
                  label={t('theme.underline_links')}
                  description="Subraya todos los enlaces para identificarlos fácilmente"
                  checked={accessibility.underlineLinks}
                  onChange={(checked) => updateAccessibility({ underlineLinks: checked })}
                  icon={<Underline size={16} />}
                />

                <AccessibilityToggle
                  id="color-blind-friendly"
                  label={t('theme.color_blind_friendly')}
                  description="Usa colores que sean distinguibles para personas con daltonismo"
                  checked={accessibility.colorBlindFriendly}
                  onChange={(checked) => updateAccessibility({ colorBlindFriendly: checked })}
                  icon={<Eye size={16} />}
                />

                <AccessibilityToggle
                  id="announce-changes"
                  label={t('theme.announce_changes')}
                  description="Anuncia cambios importantes a lectores de pantalla"
                  checked={accessibility.announceChanges}
                  onChange={(checked) => updateAccessibility({ announceChanges: checked })}
                  icon={<Volume2 size={16} />}
                />

                <AccessibilityToggle
                  id="force-focus-visible"
                  label={t('theme.force_focus_visible')}
                  description="Muestra siempre el indicador de foco para navegación con teclado"
                  checked={accessibility.forceFocusVisible}
                  onChange={(checked) => updateAccessibility({ forceFocusVisible: checked })}
                  icon={<Eye size={16} />}
                />
              </div>
            </div>

            {/* Contrast Information */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)]">Información de contraste</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-[var(--theme-border)] space-y-3">
                  <h4 className="font-medium text-[var(--theme-foreground)]">Texto principal</h4>
                  <ContrastIndicator foreground="var(--theme-foreground)" background="var(--theme-background)" />
                </div>
                <div className="p-4 rounded-lg border border-[var(--theme-border)] space-y-3">
                  <h4 className="font-medium text-[var(--theme-foreground)]">Texto secundario</h4>
                  <ContrastIndicator foreground="var(--theme-mutedForeground)" background="var(--theme-background)" />
                </div>
                <div className="p-4 rounded-lg border border-[var(--theme-border)] space-y-3">
                  <h4 className="font-medium text-[var(--theme-foreground)]">Acento</h4>
                  <ContrastIndicator foreground="var(--theme-accentForeground)" background="var(--theme-accent)" />
                </div>
                <div className="p-4 rounded-lg border border-[var(--theme-border)] space-y-3">
                  <h4 className="font-medium text-[var(--theme-foreground)]">Éxito</h4>
                  <ContrastIndicator foreground="var(--theme-successForeground)" background="var(--theme-success)" />
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'spanish' && (
          <motion.div
            {...getAnimationConfig('slide')}
            className="space-y-6"
          >
            {/* Spanish Theme Toggle */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-[var(--theme-foreground)] flex items-center gap-2">
                <span>🇪🇸</span>
                {t('theme.spanish_optimization')}
              </h3>
              
              <motion.button
                whileHover={getHoverAnimation()}
                whileTap={getTapAnimation()}
                onClick={handleSpanishThemeToggle}
                className={`w-full p-6 rounded-xl border-2 transition-all duration-300 text-left ${
                  isSpanishTheme
                    ? 'border-[#FF6B35] bg-gradient-to-r from-[#FF6B35] to-[#FF8C42] text-white shadow-lg'
                    : 'border-[var(--theme-border)] bg-[var(--theme-muted)] text-[var(--theme-foreground)] hover:border-[var(--theme-accent)]'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="text-3xl">🌮</div>
                  <div className="flex-1">
                    <div className="text-lg font-semibold mb-2">
                      {t('theme.spanish_theme_optimization')}
                    </div>
                    <div className="text-sm opacity-90">
                      {isSpanishTheme ? t('theme.spanish_theme_enabled') : t('theme.spanish_theme_disabled')}
                    </div>
                    <div className="text-xs opacity-75 mt-1">
                      {t('theme.cultural_colors_description')}
                    </div>
                  </div>
                  <div className="text-2xl">
                    {isSpanishTheme ? '✅' : '🎨'}
                  </div>
                </div>
              </motion.button>
            </div>

            {/* Color Comparison */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-[var(--theme-foreground)]">
                {t('theme.color_comparison')}
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h5 className="text-sm font-medium text-[var(--theme-mutedForeground)]">
                    {t('theme.current_palette')}
                  </h5>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.entries(colors).slice(0, 8).map(([key, color]) => (
                      <div key={key} className="text-center">
                        <div
                          className="w-10 h-10 mx-auto rounded-lg shadow-md border border-[var(--theme-border)]"
                          style={{ backgroundColor: color }}
                        />
                        <div className="text-xs mt-1 text-[var(--theme-mutedForeground)]">
                          {t(`theme.colors.${key}`)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="space-y-3">
                  <h5 className="text-sm font-medium text-[var(--theme-mutedForeground)]">
                    {t('theme.spanish_palette')}
                  </h5>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.entries(spanishOptimizedColors).slice(0, 8).map(([key, color]) => (
                      <div key={key} className="text-center">
                        <div
                          className="w-10 h-10 mx-auto rounded-lg shadow-md border border-[var(--theme-border)]"
                          style={{ backgroundColor: color }}
                        />
                        <div className="text-xs mt-1 text-[var(--theme-mutedForeground)]">
                          {t(`theme.colors.${key}`)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Cultural Information */}
            <div className="space-y-4">
              <h4 className="text-md font-medium text-[var(--theme-foreground)]">
                {t('theme.cultural_information')}
              </h4>
              
              <div className="p-4 bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-lg">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="text-xl">🧡</div>
                    <div>
                      <div className="text-sm font-medium text-[var(--theme-foreground)]">
                        {t('theme.warm_colors')}
                      </div>
                      <div className="text-xs text-[var(--theme-mutedForeground)]">
                        {t('theme.warm_colors_description')}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="text-xl">💙</div>
                    <div>
                      <div className="text-sm font-medium text-[var(--theme-foreground)]">
                        {t('theme.professional_blues')}
                      </div>
                      <div className="text-xs text-[var(--theme-mutedForeground)]">
                        {t('theme.professional_blues_description')}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="text-xl">💜</div>
                    <div>
                      <div className="text-sm font-medium text-[var(--theme-foreground)]">
                        {t('theme.sophisticated_purples')}
                      </div>
                      <div className="text-xs text-[var(--theme-mutedForeground)]">
                        {t('theme.sophisticated_purples_description')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}

export function ThemeSettings(props: ThemeSettingsProps) {
  return (
    <ClientOnly fallback={
      <div className={`space-y-6 ${props.className || ''}`}>
        <div className="flex items-center justify-between">
          <div>
            <div className="h-6 bg-[var(--theme-muted)] rounded w-32 animate-pulse"></div>
            <div className="h-4 bg-[var(--theme-muted)] rounded w-48 mt-2 animate-pulse"></div>
          </div>
          <div className="h-10 w-24 bg-[var(--theme-muted)] rounded animate-pulse"></div>
        </div>
        <div className="h-12 bg-[var(--theme-muted)] rounded animate-pulse"></div>
        <div className="space-y-4">
          <div className="h-4 bg-[var(--theme-muted)] rounded w-3/4 animate-pulse"></div>
          <div className="h-4 bg-[var(--theme-muted)] rounded w-1/2 animate-pulse"></div>
          <div className="h-4 bg-[var(--theme-muted)] rounded w-2/3 animate-pulse"></div>
        </div>
      </div>
    }>
      <ThemeSettingsInner {...props} />
    </ClientOnly>
  );
}

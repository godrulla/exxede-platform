import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Settings, History, LogIn, UserPlus, BarChart3, Rocket, Menu, X } from 'lucide-react';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { useSupabaseAuth } from '~/lib/hooks/useSupabaseAuth';

interface LandingPageProps {
  onStartProject: (prompt: string) => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenProjectHistory: () => void;
}

export function LandingPage({
  onStartProject,
  onOpenAuth,
  onOpenProfile,
  onOpenSettings,
  onOpenProjectHistory,
}: LandingPageProps) {
  const { language, t } = useLanguage();
  const { user, userProfile } = useSupabaseAuth();
  const [prompt, setPrompt] = useState('');
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  const isSpanish = language === 'es';

  const examples = isSpanish
    ? [
        'Crea una landing page para una startup de IA',
        'Construye un dashboard de analytics moderno',
        'Haz una tienda online con carrito de compras',
        'Desarrolla una aplicación de tareas pendientes',
      ]
    : [
        'Create a landing page for an AI startup',
        'Build a modern analytics dashboard',
        'Make an online store with shopping cart',
        'Develop a todo list application',
      ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (prompt.trim()) {
      onStartProject(prompt.trim());
    }
  };

  const handleExampleClick = (example: string) => {
    setPrompt(example);
  };

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Sidebar Navigation */}
      {user && (
        <>
          {/* Mobile Hamburger Menu */}
          <button
            onClick={() => setShowMobileSidebar(true)}
            className="md:hidden fixed top-6 left-6 z-40 p-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            title={t('nav.menu')}
          >
            <Menu size={20} />
          </button>

          {/* Desktop Sidebar */}
          <motion.aside
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="hidden md:flex fixed left-0 top-0 h-full w-64 bg-[var(--exxede-elements-bg-depth-2)] bg-opacity-95 backdrop-blur-sm border-r border-[var(--exxede-elements-borderColor)] z-30 flex-col"
          >
            {/* Logo */}
            <div className="p-6 border-b border-[var(--exxede-elements-borderColor)]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">E</span>
                </div>
                <span className="text-xl font-bold text-white">Exxede</span>
              </div>
            </div>

            {/* User Section */}
            <div className="p-4 border-b border-[var(--exxede-elements-borderColor)]">
              <button
                onClick={onOpenProfile}
                className="w-full flex items-center gap-3 p-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title={userProfile?.displayName || user.email?.split('@')[0]}
              >
                <User size={20} />
                <span className="truncate">{userProfile?.displayName || user.email?.split('@')[0]}</span>
              </button>
            </div>

            {/* Projects Section */}
            <div className="flex-1 p-4">
              <button
                onClick={onOpenProjectHistory}
                className="w-full flex items-center gap-3 p-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title={t('nav.projects')}
              >
                <History size={20} />
                <span>{t('nav.projects')}</span>
              </button>
            </div>

            {/* Settings Section */}
            <div className="p-4 border-t border-[var(--exxede-elements-borderColor)]">
              <button
                onClick={onOpenSettings}
                className="w-full flex items-center gap-3 p-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title={t('nav.settings')}
              >
                <Settings size={20} />
                <span>{t('nav.settings')}</span>
              </button>
            </div>
          </motion.aside>

          {/* Mobile Sidebar */}
          <AnimatePresence>
            {showMobileSidebar && (
              <>
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
                  onClick={() => setShowMobileSidebar(false)}
                />

                {/* Mobile Sidebar */}
                <motion.aside
                  initial={{ opacity: 0, x: -300 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -300 }}
                  className="md:hidden fixed left-0 top-0 h-full w-72 bg-[var(--exxede-elements-bg-depth-2)] bg-opacity-98 backdrop-blur-sm border-r border-[var(--exxede-elements-borderColor)] z-50 flex flex-col"
                >
                  {/* Logo & Close */}
                  <div className="p-6 border-b border-[var(--exxede-elements-borderColor)] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-sm">E</span>
                      </div>
                      <span className="text-xl font-bold text-white">Exxede</span>
                    </div>
                    <button
                      onClick={() => setShowMobileSidebar(false)}
                      className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* User Section */}
                  <div className="p-4 border-b border-[var(--exxede-elements-borderColor)]">
                    <button
                      onClick={() => {
                        onOpenProfile();
                        setShowMobileSidebar(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                      title={userProfile?.displayName || user.email?.split('@')[0]}
                    >
                      <User size={20} />
                      <span className="truncate">{userProfile?.displayName || user.email?.split('@')[0]}</span>
                    </button>
                  </div>

                  {/* Projects Section */}
                  <div className="flex-1 p-4">
                    <button
                      onClick={() => {
                        onOpenProjectHistory();
                        setShowMobileSidebar(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                      title={t('nav.projects')}
                    >
                      <History size={20} />
                      <span>{t('nav.projects')}</span>
                    </button>
                  </div>

                  {/* Settings Section */}
                  <div className="p-4 border-t border-[var(--exxede-elements-borderColor)]">
                    <button
                      onClick={() => {
                        onOpenSettings();
                        setShowMobileSidebar(false);
                      }}
                      className="w-full flex items-center gap-3 p-3 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                      title={t('nav.settings')}
                    >
                      <Settings size={20} />
                      <span>{t('nav.settings')}</span>
                    </button>
                  </div>
                </motion.aside>
              </>
            )}
          </AnimatePresence>
        </>
      )}

      {/* Auth Buttons (when not logged in) */}
      {!user && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-6 right-6 z-20 flex items-center gap-4"
        >
          <button
            onClick={() => onOpenAuth('signin')}
            className="flex items-center gap-2 px-4 py-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title={t('auth.signIn')}
          >
            <LogIn size={18} />
            <span className="hidden sm:inline">{t('auth.signIn')}</span>
          </button>

          <button
            onClick={() => onOpenAuth('signup')}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
            title={t('auth.signUp')}
          >
            <UserPlus size={18} />
            <span className="hidden sm:inline">{t('auth.signUp')}</span>
          </button>
        </motion.div>
      )}

      {/* Main Content */}
      <div className={`flex-1 flex flex-col items-center justify-center px-4 ${user ? 'md:ml-64' : ''}`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl w-full text-center"
        >
          {/* Hero Section */}
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} transition={{ delay: 0.1 }} className="mb-12">
            <h1 className="text-6xl font-bold text-[var(--exxede-elements-textPrimary)] mb-6">
              {isSpanish ? (
                <>
                  Crea <span className="text-[var(--exxede-elements-item-contentAccent)]">lo que quieras</span>
                </>
              ) : (
                <>
                  Build <span className="text-[var(--exxede-elements-item-contentAccent)]">anything</span>
                </>
              )}
            </h1>
            <p className="text-xl text-[var(--exxede-elements-textSecondary)] mb-8 max-w-2xl mx-auto">
              {isSpanish
                ? 'La primera plataforma de desarrollo web con IA para Hispanoamérica. Describe tu idea y observa cómo cobra vida.'
                : 'The first AI-powered web development platform for Spanish speakers. Describe your idea and watch it come to life.'}
            </p>
          </motion.div>

          {/* Chat Input */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-[var(--exxede-elements-bg-depth-2)] bg-opacity-90 backdrop-blur-sm border border-[var(--exxede-elements-borderColor)] rounded-2xl shadow-2xl p-8 mb-8"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={isSpanish ? 'Describe tu proyecto...' : 'Describe your project...'}
                  className="w-full h-32 p-4 pr-16 border-2 border-gray-200 rounded-xl text-lg resize-none focus:border-blue-500 focus:outline-none transition-colors"
                  style={{ fontFamily: 'system-ui' }}
                />
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  type="submit"
                  disabled={!prompt.trim()}
                  className="absolute right-3 top-3 w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center hover:from-blue-700 hover:to-purple-700 transition-all"
                  title={isSpanish ? 'Crear Proyecto' : 'Create Project'}
                >
                  <Rocket size={20} />
                </motion.button>
              </div>
            </form>
          </motion.div>

          {/* Example Prompts */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            <p className="text-[var(--exxede-elements-textSecondary)] text-lg">
              {isSpanish ? 'O prueba uno de estos ejemplos:' : 'Or try one of these examples:'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
              {examples.map((example, index) => (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleExampleClick(example)}
                  className="bg-[var(--exxede-elements-bg-depth-2)] bg-opacity-70 backdrop-blur-sm text-[var(--exxede-elements-textPrimary)] p-4 rounded-xl border border-[var(--exxede-elements-borderColor)] hover:bg-[var(--exxede-elements-backgroundHover)] transition-colors text-left"
                >
                  <span className="text-yellow-300 mr-2">✨</span>
                  {example}
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto"
          >
            <div className="text-center">
              <div className="w-16 h-16 bg-[var(--exxede-elements-item-contentAccent)] bg-opacity-80 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">⚡</span>
              </div>
              <h3 className="text-xl font-semibold text-[var(--exxede-elements-textPrimary)] mb-2">
                {isSpanish ? 'Desarrollo Rápido' : 'Fast Development'}
              </h3>
              <p className="text-[var(--exxede-elements-textSecondary)]">
                {isSpanish ? 'De idea a aplicación en minutos, no días' : 'From idea to app in minutes, not days'}
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-[var(--exxede-elements-item-contentAccent)] bg-opacity-80 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🎨</span>
              </div>
              <h3 className="text-xl font-semibold text-[var(--exxede-elements-textPrimary)] mb-2">
                {isSpanish ? 'Diseño Profesional' : 'Professional Design'}
              </h3>
              <p className="text-[var(--exxede-elements-textSecondary)]">
                {isSpanish
                  ? 'Interfaces modernas y responsivas automáticamente'
                  : 'Modern, responsive interfaces automatically'}
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-[var(--exxede-elements-item-contentAccent)] bg-opacity-80 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🌟</span>
              </div>
              <h3 className="text-xl font-semibold text-[var(--exxede-elements-textPrimary)] mb-2">
                {isSpanish ? 'En Español' : 'Spanish First'}
              </h3>
              <p className="text-[var(--exxede-elements-textSecondary)]">
                {isSpanish ? 'Hecho para desarrolladores hispanoamericanos' : 'Built for Spanish-speaking developers'}
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LandingPage } from './landing/LandingPage';
import { ProfessionalWorkspace } from './workspace/ProfessionalWorkspace';
import { AuroraBackground } from '~/components/ui/AuroraBackground';
import { AuthModal } from '~/components/auth/AuthModal';
import { UserProfile } from '~/components/profile/UserProfile';
import { SettingsPanel } from '~/components/settings/SettingsPanel';
import { ProjectHistory } from '~/components/projects/ProjectHistory';
import { useSupabaseAuth } from '~/lib/hooks/useSupabaseAuth';
import { initializeSettings } from '~/lib/stores/settings';
import { type Project } from '~/lib/supabase/database';

type AppState = 'landing' | 'development' | 'dashboard';

// Persistence utilities
const WORKSPACE_STATE_KEY = 'exxede_workspace_state';

interface WorkspaceState {
  appState: AppState;
  currentProject: string;
  loadedProject: Project | null;
  timestamp: number;
}

const saveWorkspaceState = (state: Omit<WorkspaceState, 'timestamp'>) => {
  try {
    const stateWithTimestamp: WorkspaceState = {
      ...state,
      timestamp: Date.now(),
    };
    localStorage.setItem(WORKSPACE_STATE_KEY, JSON.stringify(stateWithTimestamp));
  } catch (error) {
    console.error('Failed to save workspace state:', error);
  }
};

const loadWorkspaceState = (): Partial<WorkspaceState> => {
  try {
    const stored = localStorage.getItem(WORKSPACE_STATE_KEY);

    if (!stored) {
      return {};
    }

    const state: WorkspaceState = JSON.parse(stored);

    // Check if state is not too old (24 hours)
    const maxAge = 24 * 60 * 60 * 1000;

    if (Date.now() - state.timestamp > maxAge) {
      localStorage.removeItem(WORKSPACE_STATE_KEY);
      return {};
    }

    return state;
  } catch (error) {
    console.error('Failed to load workspace state:', error);
    return {};
  }
};

const clearWorkspaceState = () => {
  try {
    localStorage.removeItem(WORKSPACE_STATE_KEY);
  } catch (error) {
    console.error('Failed to clear workspace state:', error);
  }
};

export function SimpleApp() {
  const [appState, setAppState] = useState<AppState>('landing');
  const [currentProject, setCurrentProject] = useState<string>('');
  const [loadedProject, setLoadedProject] = useState<Project | null>(null);
  const [isRestoringState, setIsRestoringState] = useState(true);

  // Modal states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProjectHistory, setShowProjectHistory] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  const { user, userProfile, loading } = useSupabaseAuth();

  useEffect(() => {
    initializeSettings();

    // Restore workspace state on page load
    const savedState = loadWorkspaceState();

    if (savedState.appState && savedState.currentProject) {
      setAppState(savedState.appState);
      setCurrentProject(savedState.currentProject);
      setLoadedProject(savedState.loadedProject || null);
    }

    setIsRestoringState(false);
  }, []);

  // Save workspace state whenever it changes
  useEffect(() => {
    if (!isRestoringState) {
      saveWorkspaceState({ appState, currentProject, loadedProject });
    }
  }, [appState, currentProject, loadedProject, isRestoringState]);

  const handleStartProject = (prompt: string) => {
    setCurrentProject(prompt);
    setLoadedProject(null);
    setAppState('development');
  };

  const handleOpenProject = (project: Project) => {
    setLoadedProject(project);
    setCurrentProject(project.name);
    setAppState('development');
  };

  const handleBackToLanding = () => {
    setAppState('landing');
    setCurrentProject('');
    setLoadedProject(null);

    // Clear workspace state when going back to landing
    clearWorkspaceState();
  };

  const handleOpenAuth = (mode: 'signin' | 'signup' = 'signin') => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  const handleOpenProfile = () => {
    setShowUserProfile(true);
  };

  const handleOpenSettings = () => {
    setShowSettings(true);
  };

  const handleOpenProjectHistory = () => {
    setShowProjectHistory(true);
  };

  // Show loading spinner while auth is loading or restoring state
  if (loading || isRestoringState) {
    return (
      <div className="h-screen w-screen flex items-center justify-center">
        <AuroraBackground intensity="medium" showShootingStars={true} />
        <div className="relative z-10 text-center">
          <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">{isRestoringState ? 'Restaurando sesión...' : 'Cargando Exxede...'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden relative">
      {/* Aurora Background */}
      <AuroraBackground
        intensity={appState === 'landing' ? 'medium' : 'low'}
        showShootingStars={appState === 'landing'}
      />

      {/* Main Content */}
      <div className="relative z-10 h-full">
        <AnimatePresence mode="wait">
          {appState === 'landing' ? (
            <LandingPage
              key="landing"
              onStartProject={handleStartProject}
              onOpenAuth={handleOpenAuth}
              onOpenProfile={handleOpenProfile}
              onOpenSettings={handleOpenSettings}
              onOpenProjectHistory={handleOpenProjectHistory}
            />
          ) : (
            <motion.div
              key="workspace"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="h-full"
            >
              <ProfessionalWorkspace
                initialPrompt={currentProject}
                loadedProject={loadedProject}
                onBackToLanding={handleBackToLanding}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Modals */}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} initialMode={authMode} />

      <UserProfile
        isOpen={showUserProfile}
        onClose={() => setShowUserProfile(false)}
        onOpenSettings={handleOpenSettings}
      />

      <SettingsPanel isOpen={showSettings} onClose={() => setShowSettings(false)} />

      <ProjectHistory
        isOpen={showProjectHistory}
        onClose={() => setShowProjectHistory(false)}
        onOpenProject={handleOpenProject}
      />
    </div>
  );
}

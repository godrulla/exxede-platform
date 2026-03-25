import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code,
  Eye,
  Terminal,
  MessageCircle,
  X,
  ChevronLeft,
  ChevronRight,
  History,
  Menu,
  Sidebar,
  Settings,
  FolderOpen,
  User,
  Home,
  FolderOpen as FileFolder,
  ChevronDown,
  Rocket,
  UserPlus,
  Shield,
  CheckCircle,
  Users,
  Bug,
  TestTube,
} from 'lucide-react';
import { exxedeWorkbenchStore } from '~/lib/stores/exxede-workbench';
import { ExxedeEditor } from '../editor/ExxedeEditor';
import { ExxedeFileTree } from '../file-tree/ExxedeFileTree';
import { ChatHistory } from '../chat/ChatHistory';
import { useLanguage } from '~/lib/hooks/useLanguage';
import { useResponsiveLayout, usePanelPersistence } from '~/lib/hooks/useResponsiveLayout';
import { ResizablePanel, PanelGroup, type PanelConfig } from '~/components/ui/ResizablePanel';
import { SettingsPanel } from '~/components/settings/SettingsPanel';
import { ProjectHistory } from '~/components/projects/ProjectHistory';
import { UserProfile } from '~/components/profile/UserProfile';
import { CodeReviewSystem } from '~/components/ai/CodeReviewSystem';
import { CollaborationPanel } from '~/components/collaboration/CollaborationPanel';
import { collaborationStore } from '~/lib/stores/collaboration';
import { DebugPanel } from '~/components/debug/DebugPanel';
import { TestPanel } from '~/components/testing/TestPanel';

interface ChatSession {
  id: string;
  projectName: string;
  messages: any[];
  timestamp: Date;
  lastActivity: Date;
}

interface ExxedeWorkbenchProps {
  isVisible?: boolean;
  onClose?: () => void;
  files?: any[]; // Main workspace files
  onFileSelect?: (file: any) => void; // Main workspace file selection
  onFileCreate?: (filePath: string) => void; // Main workspace file creation
  showInviteButton?: boolean; // Show invite member button
  onInviteMember?: () => void; // Invite member callback
  
  // Chat props
  messages?: any[];
  input?: string;
  setInput?: (input: string) => void;
  isLoading?: boolean;
  sendMessage?: (message: string) => void;
  messagesEndRef?: React.RefObject<HTMLDivElement>;
  chatHistory?: any[];
  clearChatHistory?: () => void;
  loadPreviousSession?: (sessionId: string) => void;
  currentSessionId?: string;
}

export function ExxedeWorkbench({
  isVisible = true,
  onClose,
  files: workspaceFiles,
  onFileSelect: onWorkspaceFileSelect,
  onFileCreate: onWorkspaceFileCreate,
  showInviteButton = false,
  onInviteMember,
  
  // Chat props
  messages = [],
  input = '',
  setInput,
  isLoading = false,
  sendMessage,
  messagesEndRef,
  chatHistory = [],
  clearChatHistory,
  loadPreviousSession,
  currentSessionId,
}: ExxedeWorkbenchProps) {
  const { language, t } = useLanguage();
  const [showMainMenu, setShowMainMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showProjectHistory, setShowProjectHistory] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [showProjectSwitcher, setShowProjectSwitcher] = useState(false);
  const [fileOperationNotifications, setFileOperationNotifications] = useState<
    Array<{
      id: string;
      type: 'create' | 'update' | 'delete';
      message: string;
      timestamp: number;
    }>
  >([]);
  const [fileOperationInProgress, setFileOperationInProgress] = useState<string | null>(null);

  // Responsive layout management
  const { isMobile, isTablet, isDesktop, isWide, getCurrentConfig, updateConfig, currentBreakpoint } =
    useResponsiveLayout({
      persistKey: 'exxede-workbench-layout',
    });

  // Panel persistence
  const { updateSize, getSize } = usePanelPersistence('exxede-workbench');

  // Panel configurations for responsive behavior
  const leftSidebarConfig: PanelConfig = {
    id: 'left-sidebar',
    minSize: 200,
    maxSize: 400,
    defaultSize: getSize('left-sidebar', 280),
    collapsible: true,
    responsive: {
      mobile: {
        minSize: 200,
        maxSize: 280,
        defaultSize: getSize('left-sidebar', 240),
        collapsible: true,
        collapsedSize: 0,
      },
      tablet: {
        minSize: 200,
        maxSize: 320,
        defaultSize: getSize('left-sidebar', 240),
      },
      desktop: {
        minSize: 240,
        maxSize: 400,
        defaultSize: getSize('left-sidebar', 280),
      },
      wide: {
        minSize: 280,
        maxSize: 480,
        defaultSize: getSize('left-sidebar', 320),
      },
    },
  };

  const rightSidebarConfig: PanelConfig = {
    id: 'right-sidebar',
    minSize: 200,
    maxSize: 400,
    defaultSize: getSize('right-sidebar', 300),
    collapsible: true,
    responsive: {
      mobile: {
        minSize: 0,
        maxSize: 280,
        defaultSize: 0,
        collapsible: true,
        collapsedSize: 0,
      },
      tablet: {
        minSize: 200,
        maxSize: 350,
        defaultSize: getSize('right-sidebar', 280),
      },
      desktop: {
        minSize: 250,
        maxSize: 400,
        defaultSize: getSize('right-sidebar', 300),
      },
      wide: {
        minSize: 300,
        maxSize: 450,
        defaultSize: getSize('right-sidebar', 350),
      },
    },
  };

  // Panel state management
  const [leftPanelSize, setLeftPanelSize] = useState(leftSidebarConfig.defaultSize);
  const [rightPanelSize, setRightPanelSize] = useState(rightSidebarConfig.defaultSize);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false); // Always show file explorer by default
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false); // Right panel visible by default
  const [leftPanelHover, setLeftPanelHover] = useState(false);
  const [rightPanelHover, setRightPanelHover] = useState(false);
  const [rightPanelView, setRightPanelView] = useState<'terminal' | 'chat' | 'collaboration'>('chat'); // Default to chat

  // Update panel visibility based on breakpoint
  useEffect(() => {
    const config = getCurrentConfig();

    // On mobile, both panels should be collapsed by default for better UX
    if (isMobile) {
      setLeftPanelCollapsed(true);
      setRightPanelCollapsed(true);
    } else {
      // Always keep file explorer visible on larger screens
      setLeftPanelCollapsed(false);
      setRightPanelCollapsed(config.rightSidebarCollapsed || false);
    }
  }, [currentBreakpoint, getCurrentConfig, isMobile]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      if (showMainMenu && !target.closest('.main-menu-container')) {
        setShowMainMenu(false);
      }

      if (showProjectSwitcher && !target.closest('.project-switcher-container')) {
        setShowProjectSwitcher(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMainMenu, showProjectSwitcher]);

  // Add file operation notification
  const addFileOperationNotification = (type: 'create' | 'update' | 'delete', filePath: string) => {
    const notification = {
      id: Date.now().toString(),
      type,
      message: `${type === 'create' ? 'Archivo creado' : type === 'update' ? 'Archivo actualizado' : 'Archivo eliminado'}: ${filePath}`,
      timestamp: Date.now(),
    };

    setFileOperationNotifications((prev) => [...prev, notification]);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      setFileOperationNotifications((prev) => prev.filter((n) => n.id !== notification.id));
    }, 5000);
  };

  // Remove notification manually
  const removeNotification = (id: string) => {
    setFileOperationNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleLeftPanelResize = (size: number) => {
    setLeftPanelSize(size);
    updateSize('left-sidebar', size);
  };

  const handleRightPanelResize = (size: number) => {
    setRightPanelSize(size);
    updateSize('right-sidebar', size);
  };

  const handleLeftPanelCollapse = (collapsed: boolean) => {
    setLeftPanelCollapsed(collapsed);
    updateConfig(currentBreakpoint as any, { leftSidebarCollapsed: collapsed });
  };

  const handleRightPanelCollapse = (collapsed: boolean) => {
    setRightPanelCollapsed(collapsed);
    updateConfig(currentBreakpoint as any, { rightSidebarCollapsed: collapsed });
  };

  const showWorkbench = useStore(exxedeWorkbenchStore.showWorkbench);
  const currentView = useStore(exxedeWorkbenchStore.currentView);
  const files = useStore(exxedeWorkbenchStore.files);
  const selectedFile = useStore(exxedeWorkbenchStore.selectedFile);
  const showTerminal = useStore(exxedeWorkbenchStore.showTerminal);
  const terminalOutput = useStore(exxedeWorkbenchStore.terminalOutput);
  const previewUrl = useStore(exxedeWorkbenchStore.previewUrl);
  const projectName = useStore(exxedeWorkbenchStore.projectName);
  const layout = useStore(exxedeWorkbenchStore.layout);
  
  // Collaboration store
  const isCollaborationConnected = useStore(collaborationStore.isConnected);
  const isCollaborationConnecting = useStore(collaborationStore.isConnecting);
  const connectedUsers = useStore(collaborationStore.connectedUsers);

  const visible = isVisible && showWorkbench;
  const currentConfig = getCurrentConfig();

  // Convert workspace files to format expected by ExxedeFileTree
  const convertWorkspaceFilesToFileTree = (workspaceFiles: any[]) => {
    const fileTree: Record<string, any> = {};

    const processNode = (node: any) => {
      if (node.type === 'file') {
        fileTree[node.path] = {
          content: node.content || '',
          path: node.path,
          size: node.content?.length || 0,
          lastModified: new Date(),
          exists: true,
          binary: false,
          modified: false,
        };
      }

      if (node.children) {
        node.children.forEach(processNode);
      }
    };

    workspaceFiles.forEach(processNode);

    return fileTree;
  };

  const setCurrentView = (view: 'code' | 'preview' | 'terminal' | 'chat' | 'review' | 'debug' | 'test') => {
    exxedeWorkbenchStore.setCurrentView(view);
  };

  const handleFileSelect = (filePath: string) => {
    // Use main workspace file selection if available
    if (onWorkspaceFileSelect) {
      // Find the file in workspace files
      const file = workspaceFiles?.find((f) => f.path === filePath);

      if (file) {
        onWorkspaceFileSelect(file);
      }
    }

    // Also update workbench store for consistency
    exxedeWorkbenchStore.setSelectedFile(filePath);
    setCurrentView('code');
  };

  const handleFileUpdate = async (filePath: string, content: string) => {
    setFileOperationInProgress(filePath);

    try {
      // Update file in workbench store
      exxedeWorkbenchStore.updateFile(filePath, content);

      // Show notification
      addFileOperationNotification('update', filePath);
    } finally {
      setFileOperationInProgress(null);
    }
  };

  const handleFileDelete = async (filePath: string) => {
    setFileOperationInProgress(filePath);

    try {
      // Remove file from workbench store
      exxedeWorkbenchStore.removeFile(filePath);

      // Show notification
      addFileOperationNotification('delete', filePath);

      // If this was the selected file, clear selection
      if (selectedFile === filePath) {
        exxedeWorkbenchStore.setSelectedFile('');
      }
    } finally {
      setFileOperationInProgress(null);
    }
  };

  const handleFileCreate = async (filePath: string) => {
    setFileOperationInProgress(filePath);

    try {
      // Use main workspace file creation if available
      if (onWorkspaceFileCreate) {
        onWorkspaceFileCreate(filePath);
      } else {
        // Fallback to workbench store
        exxedeWorkbenchStore.updateFile(filePath, '');
        exxedeWorkbenchStore.setSelectedFile(filePath);
      }

      // Show notification
      addFileOperationNotification('create', filePath);
      setCurrentView('code');
    } finally {
      setFileOperationInProgress(null);
    }
  };

  const handleClose = () => {
    exxedeWorkbenchStore.setShowWorkbench(false);
    onClose?.();
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'code':
        return selectedFile ? (
          <ExxedeEditor
            filePath={selectedFile}
            content={files[selectedFile]?.content || ''}
            onSave={handleFileUpdate}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <div className="text-center">
              <Code size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">
                {language === 'es' ? 'Selecciona un archivo' : 'Select a file'}
              </p>
              <p className="text-sm">
                {language === 'es'
                  ? 'Elige un archivo del explorador para comenzar a editar'
                  : 'Choose a file from the explorer to start editing'}
              </p>
            </div>
          </div>
        );

      case 'preview':
        return previewUrl ? (
          <div className="h-full bg-white overflow-hidden relative">
            <div className="absolute top-2 right-2 z-10">
              <div className="flex items-center gap-2 px-2 py-1 bg-green-100 dark:bg-green-900 rounded text-green-800 dark:text-green-200 text-xs">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                {language === 'es' ? 'Vista previa activa' : 'Preview active'}
              </div>
            </div>
            <iframe src={previewUrl} className="w-full h-full border-none" title="Vista previa de la aplicación" />
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400 overflow-hidden">
            <div className="text-center">
              <Eye size={48} className="mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium mb-2">
                {language === 'es' ? 'Vista previa no disponible' : 'Preview not available'}
              </p>
              <p className="text-sm mb-4">
                {language === 'es'
                  ? 'Inicia un servidor de desarrollo para ver la vista previa'
                  : 'Start a development server to see the preview'}
              </p>
              <div className="flex items-center justify-center gap-2 text-xs">
                <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                {language === 'es' ? 'Esperando servidor' : 'Waiting for server'}
              </div>
            </div>
          </div>
        );


      case 'review':
        return (
          <div className="h-full bg-white dark:bg-gray-900 overflow-hidden">
            <CodeReviewSystem
              files={workspaceFiles ? Object.keys(convertWorkspaceFilesToFileTree(workspaceFiles)) : Object.keys(files)}
              onReviewComplete={(review) => {
                console.log('Code review completed:', review);
                
                // Show review completion notification
                addFileOperationNotification(
                  'update',
                  `${language === 'es' ? 'Revisión completada' : 'Review completed'}: ${review.files.join(', ')}`
                );
              }}
            />
          </div>
        );

      case 'debug':
        return (
          <div className="h-full bg-white dark:bg-gray-900 overflow-hidden">
            <DebugPanel 
              isVisible={true}
              className="h-full"
            />
          </div>
        );

      case 'test':
        return (
          <div className="h-full bg-white dark:bg-gray-900 overflow-hidden">
            <TestPanel 
              isVisible={true}
              className="h-full"
            />
          </div>
        );

      // Chat moved to right sidebar

      default:
        return null;
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <div className="min-h-screen max-h-screen bg-white dark:bg-gray-900 flex flex-col overflow-hidden">
      {/* Full-screen workspace layout */}
      {/* Enhanced Header with Navigation */}
      <div
        className={`flex items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex-shrink-0 ${
          isMobile ? 'px-2 py-2' : 'p-3'
        }`}
      >
        <div className="flex items-center gap-3">
          {/* Back button */}
          <button
            onClick={handleClose}
            className={`hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white ${
              isMobile ? 'p-2' : 'p-1'
            }`}
            title={language === 'es' ? 'Volver a proyectos' : 'Back to projects'}
          >
            <ChevronLeft size={isMobile ? 20 : 16} />
          </button>

          {/* Breadcrumb Navigation */}
          <div className={`flex items-center gap-2 ${isMobile ? 'text-xs' : 'text-sm'}`}>
            <Home size={isMobile ? 12 : 14} className="text-gray-500 dark:text-gray-400" />
            {!isMobile && (
              <>
                <span className="text-gray-500 dark:text-gray-400">/</span>
                <button
                  onClick={handleClose}
                  className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:underline"
                >
                  {language === 'es' ? 'Proyectos' : 'Projects'}
                </button>
                <span className="text-gray-500 dark:text-gray-400">/</span>
              </>
            )}

            {/* Project Switcher Dropdown */}
            <div className="relative project-switcher-container">
              <button
                onClick={() => setShowProjectSwitcher(!showProjectSwitcher)}
                className={`flex items-center gap-1 text-gray-900 dark:text-white font-medium hover:text-purple-600 dark:hover:text-purple-400 transition-colors ${
                  isMobile ? 'text-sm' : ''
                }`}
              >
                <span className="truncate max-w-32">{projectName || 'Exxede Workspace'}</span>
                <ChevronDown size={isMobile ? 10 : 12} />
              </button>

              {/* Project Switcher Dropdown */}
              {showProjectSwitcher && (
                <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
                  <div className="py-2">
                    <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {language === 'es' ? 'Proyecto Actual' : 'Current Project'}
                    </div>
                    <div className="px-3 py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-l-2 border-purple-500">
                      <div className="font-medium">{projectName || 'Exxede Workspace'}</div>
                      <div className="text-xs opacity-75">{language === 'es' ? 'Activo' : 'Active'}</div>
                    </div>

                    <hr className="my-2 border-gray-200 dark:border-gray-600" />

                    <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      {language === 'es' ? 'Proyectos Recientes' : 'Recent Projects'}
                    </div>

                    {/* Mock recent projects - replace with actual data */}
                    <button className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300">
                      <FileFolder size={14} />
                      <div>
                        <div className="text-sm font-medium">Mi App React</div>
                        <div className="text-xs opacity-75">{language === 'es' ? 'Hace 2 horas' : '2 hours ago'}</div>
                      </div>
                    </button>

                    <button className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300">
                      <FileFolder size={14} />
                      <div>
                        <div className="text-sm font-medium">Landing Page</div>
                        <div className="text-xs opacity-75">{language === 'es' ? 'Ayer' : 'Yesterday'}</div>
                      </div>
                    </button>

                    <hr className="my-2 border-gray-200 dark:border-gray-600" />

                    <button
                      onClick={() => {
                        setShowProjectHistory(true);
                        setShowProjectSwitcher(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                    >
                      <FolderOpen size={14} />
                      {language === 'es' ? 'Ver Todos los Proyectos' : 'View All Projects'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Exxede Logo */}
          <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center ml-2">
            <Code className="text-white" size={16} />
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Status indicator - minimal */}
          {!isMobile && (
            <div className="flex items-center gap-1 px-2 py-1 bg-green-100 dark:bg-green-900 rounded text-green-800 dark:text-green-200 text-xs">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            </div>
          )}

          {/* Icon-only navigation */}
          <div className="flex items-center gap-1">
            {/* Settings */}
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title={language === 'es' ? 'Configuración' : 'Settings'}
            >
              <Settings size={16} />
            </button>

            {/* Projects */}
            <button
              onClick={() => setShowProjectHistory(!showProjectHistory)}
              className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title={language === 'es' ? 'Mis proyectos' : 'My projects'}
            >
              <FolderOpen size={16} />
            </button>

            {/* Profile */}
            <button
              onClick={() => setShowUserProfile(!showUserProfile)}
              className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              title={language === 'es' ? 'Perfil' : 'Profile'}
            >
              <User size={16} />
            </button>

            {/* Invite Member (icon only) */}
            {showInviteButton && (
              <button
                onClick={onInviteMember}
                className="p-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
                title={language === 'es' ? 'Invitar miembro' : 'Invite Member'}
              >
                <UserPlus size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main workspace content with responsive panels */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left edge trigger for hover */}
        {leftPanelCollapsed && (
          <div 
            className="absolute left-0 top-0 w-2 h-full z-10"
            onMouseEnter={() => setLeftPanelHover(true)}
            style={{ cursor: 'e-resize' }}
          />
        )}
        
        {/* Right edge trigger for hover */}
        {rightPanelCollapsed && (
          <div 
            className="absolute right-0 top-0 w-2 h-full z-10"
            onMouseEnter={() => setRightPanelHover(true)}
            style={{ cursor: 'w-resize' }}
          />
        )}
        
        <PanelGroup
          direction="horizontal"
          className="h-full"
          onLayoutChange={(layout) => {
            // Handle layout changes for persistence
            Object.entries(layout).forEach(([panelId, size]) => {
              updateSize(panelId, size);
            });
          }}
        >
          {/* Left sidebar - File tree */}
          <ResizablePanel
            id="left-sidebar"
            direction="horizontal"
            size={leftPanelSize}
            config={leftSidebarConfig}
            collapsed={leftPanelCollapsed && !leftPanelHover}
            onResize={handleLeftPanelResize}
            onCollapse={handleLeftPanelCollapse}
            className="border-r border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
            ariaLabel={language === 'es' ? 'Explorador de archivos' : 'File explorer'}
            showResizeHandle={!isMobile}
          >
            <div 
              className="h-full overflow-y-auto"
              onMouseEnter={() => setLeftPanelHover(true)}
              onMouseLeave={() => setLeftPanelHover(false)}
            >
              <ExxedeFileTree
                files={workspaceFiles ? convertWorkspaceFilesToFileTree(workspaceFiles) : files}
                onFileSelect={handleFileSelect}
                onFileCreate={handleFileCreate}
                onFileUpdate={handleFileUpdate}
                onFileDelete={handleFileDelete}
                operationInProgress={fileOperationInProgress || undefined}
              />
            </div>
          </ResizablePanel>

          {/* Main content area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* View Tabs */}
            <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex-shrink-0">
              <button
                onClick={() => setCurrentView('code')}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  currentView === 'code'
                    ? 'bg-white dark:bg-gray-900 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Code size={16} />
                {language === 'es' ? 'Editor' : 'Code'}
                {selectedFile && <div className="w-2 h-2 bg-green-500 rounded-full ml-1" />}
              </button>

              <button
                onClick={() => setCurrentView('preview')}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  currentView === 'preview'
                    ? 'bg-white dark:bg-gray-900 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Eye size={16} />
                {language === 'es' ? 'Vista previa' : 'Preview'}
                {previewUrl && <div className="w-2 h-2 bg-green-500 rounded-full ml-1 animate-pulse" />}
              </button>

              <button
                onClick={() => setCurrentView('review')}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  currentView === 'review'
                    ? 'bg-white dark:bg-gray-900 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Shield size={16} />
                {language === 'es' ? 'Revisión' : 'Review'}
                {selectedFile && <div className="w-2 h-2 bg-orange-500 rounded-full ml-1" />}
              </button>

              <button
                onClick={() => setCurrentView('debug')}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  currentView === 'debug'
                    ? 'bg-white dark:bg-gray-900 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Bug size={16} />
                {language === 'es' ? 'Depurar' : 'Debug'}
              </button>

              <button
                onClick={() => setCurrentView('test')}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                  currentView === 'test'
                    ? 'bg-white dark:bg-gray-900 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <TestTube size={16} />
                {language === 'es' ? 'Pruebas' : 'Tests'}
              </button>

              {/* Toggle buttons for mobile */}
              {isMobile && (
                <div className="flex items-center gap-2 ml-auto pr-4">
                  <button
                    onClick={() => handleLeftPanelCollapse(!leftPanelCollapsed)}
                    className={`p-2 rounded transition-colors ${
                      leftPanelCollapsed
                        ? 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                        : 'hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                    title={language === 'es' ? 'Mostrar/ocultar archivos' : 'Toggle file tree'}
                  >
                    <Sidebar size={16} />
                  </button>
                  <button
                    onClick={() => handleRightPanelCollapse(!rightPanelCollapsed)}
                    className={`p-2 rounded transition-colors ${
                      rightPanelCollapsed
                        ? 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                        : 'hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                    title={language === 'es' ? 'Mostrar/ocultar panel derecho' : 'Toggle right panel'}
                  >
                    <MessageCircle size={16} />
                    {terminalOutput.length > 0 && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full"></span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden">{renderCurrentView()}</div>
          </div>

          {/* Right sidebar - Terminal & Chat */}
          <ResizablePanel
            id="right-sidebar"
            direction="horizontal"
            size={rightPanelSize}
            config={rightSidebarConfig}
            collapsed={rightPanelCollapsed && !rightPanelHover}
            onResize={handleRightPanelResize}
            onCollapse={handleRightPanelCollapse}
            className="border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800"
            ariaLabel={language === 'es' ? 'Terminal y Chat' : 'Terminal and Chat'}
            showResizeHandle={!isMobile}
          >
            <div 
              className="h-full flex flex-col"
              onMouseEnter={() => setRightPanelHover(true)}
              onMouseLeave={() => setRightPanelHover(false)}
            >
              {/* Right Panel Tabs */}
              <div className="flex border-b border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 flex-shrink-0">
                <button
                  onClick={() => setRightPanelView('terminal')}
                  className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors flex-1 ${
                    rightPanelView === 'terminal'
                      ? 'bg-white dark:bg-gray-800 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Terminal size={14} />
                  Terminal
                  {terminalOutput.length > 0 && <div className="w-2 h-2 bg-green-500 rounded-full" />}
                </button>
                
                <button
                  onClick={() => setRightPanelView('chat')}
                  className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors flex-1 ${
                    rightPanelView === 'chat'
                      ? 'bg-white dark:bg-gray-800 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <MessageCircle size={14} />
                  Chat
                  {messages.length > 0 && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                </button>
                
                <button
                  onClick={() => setRightPanelView('collaboration')}
                  className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors flex-1 ${
                    rightPanelView === 'collaboration'
                      ? 'bg-white dark:bg-gray-800 text-purple-600 dark:text-purple-400 border-b-2 border-purple-600'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Users size={14} />
                  {language === 'es' ? 'Colaborar' : 'Collaborate'}
                  {/* WebSocket Status Indicator */}
                  <div 
                    className={`w-2 h-2 rounded-full ${
                      isCollaborationConnected 
                        ? 'bg-green-500 animate-pulse' 
                        : isCollaborationConnecting 
                        ? 'bg-yellow-500 animate-pulse' 
                        : 'bg-gray-400'
                    }`} 
                    title={
                      isCollaborationConnected 
                        ? (language === 'es' ? `Conectado (${Object.keys(connectedUsers).length} usuarios)` : `Connected (${Object.keys(connectedUsers).length} users)`)
                        : isCollaborationConnecting 
                        ? (language === 'es' ? 'Conectando...' : 'Connecting...')
                        : (language === 'es' ? 'Desconectado' : 'Disconnected')
                    } 
                  />
                </button>
              </div>

              {/* Content Area */}
              <div className="flex-1 overflow-hidden">
                {rightPanelView === 'terminal' ? (
                  <div className="h-full flex flex-col">
                    {/* Terminal Header */}
                    <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <Terminal size={16} className="text-green-600" />
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          Terminal
                        </h3>
                        {terminalOutput.length > 0 && (
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Clear Terminal Button */}
                        <button
                          onClick={() => exxedeWorkbenchStore.clearTerminalOutput()}
                          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                          title={language === 'es' ? 'Limpiar terminal' : 'Clear terminal'}
                        >
                          <X size={16} />
                        </button>

                        {/* Collapse button for mobile */}
                        {(isMobile || isTablet) && (
                          <button
                            onClick={() => handleRightPanelCollapse(true)}
                            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                            title={language === 'es' ? 'Minimizar terminal' : 'Minimize terminal'}
                          >
                            <ChevronRight size={16} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Terminal Content */}
                    <div className="flex-1 bg-black text-green-400 font-mono text-sm p-4 overflow-y-auto">
                      {terminalOutput.length === 0 ? (
                        <div className="text-gray-500">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            {language === 'es' ? 'Terminal listo' : 'Terminal ready'}
                          </div>
                          <div className="text-xs">
                            {language === 'es'
                              ? 'Los comandos ejecutados por Exxede aparecerán aquí...'
                              : 'Commands executed by Exxede will appear here...'}
                          </div>
                        </div>
                      ) : (
                        terminalOutput.map((line, index) => (
                          <div key={index} className="mb-1 whitespace-pre-wrap">
                            {line}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : rightPanelView === 'chat' ? (
                  <div className="h-full flex flex-col bg-white dark:bg-gray-800">
                    {/* Chat Header */}
                    <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-900 flex-shrink-0">
                      <div className="flex items-center gap-2">
                        <MessageCircle size={16} className="text-blue-600" />
                        <h3 className="font-medium text-gray-900 dark:text-white">
                          {language === 'es' ? 'Chat AI' : 'AI Chat'}
                        </h3>
                        {messages.length > 0 && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Clear Chat Button */}
                        {clearChatHistory && (
                          <button
                            onClick={clearChatHistory}
                            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                            title={language === 'es' ? 'Limpiar chat' : 'Clear chat'}
                          >
                            <X size={16} />
                          </button>
                        )}

                        {/* Collapse button for mobile */}
                        {(isMobile || isTablet) && (
                          <button
                            onClick={() => handleRightPanelCollapse(true)}
                            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                            title={language === 'es' ? 'Minimizar chat' : 'Minimize chat'}
                          >
                            <ChevronRight size={16} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Chat Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {messages.length === 0 ? (
                        <div className="text-center text-gray-500 dark:text-gray-400">
                          <MessageCircle size={32} className="mx-auto mb-2 opacity-50" />
                          <p className="text-sm">
                            {language === 'es' 
                              ? 'Comienza una conversación con el AI' 
                              : 'Start a conversation with AI'}
                          </p>
                        </div>
                      ) : (
                        messages.map((message, index) => (
                          <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-3 rounded-lg ${
                              message.role === 'user'
                                ? 'bg-purple-600 text-white'
                                : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                            }`}>
                              <p className="text-sm">{message.content}</p>
                            </div>
                          </div>
                        ))
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Chat Input */}
                    {setInput && sendMessage && (
                      <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                if (input.trim()) {
                                  sendMessage(input.trim());
                                }
                              }
                            }}
                            placeholder={language === 'es' ? 'Escribe tu mensaje...' : 'Type your message...'}
                            className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
                            disabled={isLoading}
                          />
                          <button
                            onClick={() => {
                              if (input.trim()) {
                                sendMessage(input.trim());
                              }
                            }}
                            disabled={isLoading || !input.trim()}
                            className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                          >
                            {isLoading ? (
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <MessageCircle size={16} />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : rightPanelView === 'collaboration' ? (
                  <div className="h-full">
                    <CollaborationPanel projectId={projectName || 'default-project'} />
                  </div>
                ) : null}
              </div>
            </div>
          </ResizablePanel>
        </PanelGroup>
      </div>


      {/* Settings Panel */}
      <SettingsPanel isOpen={showSettings} onClose={() => setShowSettings(false)} />

      {/* Project History */}
      <ProjectHistory
        isOpen={showProjectHistory}
        onClose={() => setShowProjectHistory(false)}
        onOpenProject={(project) => {
          console.log('Opening project:', project);

          // TODO: Implement project switching
          setShowProjectHistory(false);
        }}
      />

      {/* User Profile */}
      <UserProfile
        isOpen={showUserProfile}
        onClose={() => setShowUserProfile(false)}
        onOpenSettings={() => {
          setShowUserProfile(false);
          setShowSettings(true);
        }}
      />

      {/* File Operation Notifications */}
      <div className={`fixed z-50 space-y-2 ${isMobile ? 'bottom-4 left-4 right-4' : 'top-4 right-4'}`}>
        <AnimatePresence>
          {fileOperationNotifications.map((notification) => (
            <motion.div
              key={notification.id}
              initial={{ opacity: 0, x: isMobile ? 0 : 100, y: isMobile ? 100 : 0, scale: 0.8 }}
              animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: isMobile ? 0 : 100, y: isMobile ? 100 : 0, scale: 0.8 }}
              transition={{ duration: 0.3 }}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border ${
                isMobile ? 'w-full' : 'max-w-sm'
              } ${
                notification.type === 'create'
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700 text-green-800 dark:text-green-200'
                  : notification.type === 'update'
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700 text-blue-800 dark:text-blue-200'
                    : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700 text-red-800 dark:text-red-200'
              }`}
            >
              <div className="flex-shrink-0">
                {notification.type === 'create' ? (
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                ) : notification.type === 'update' ? (
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                ) : (
                  <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className={`font-medium ${isMobile ? 'text-sm' : 'text-sm'} truncate`}>{notification.message}</p>
              </div>

              <button
                onClick={() => removeNotification(notification.id)}
                className={`flex-shrink-0 p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded transition-colors ${
                  isMobile ? 'p-2' : 'p-1'
                }`}
              >
                <X size={isMobile ? 16 : 14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

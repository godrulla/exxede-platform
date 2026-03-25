import { atom, map, type MapStore, type ReadableAtom, type WritableAtom } from 'nanostores';
import { ExxedeActionRunner } from '~/lib/exxede/action-runner';
import type { ActionCallbackData, ArtifactCallbackData } from '~/lib/exxede/message-parser';
import { webContainerManager } from '~/lib/web-container/manager';
import { createScopedLogger } from '~/utils/logger';
import { unreachable } from '~/utils/unreachable';

const logger = createScopedLogger('ExxedeWorkbenchStore');

export interface ExxedeArtifactState {
  id: string;
  title: string;
  type?: string;
  closed: boolean;
  runner: ExxedeActionRunner;
  created: Date;
  modified: Date;
}

export type ExxedeArtifactUpdateState = Pick<ExxedeArtifactState, 'title' | 'closed'>;

type ExxedeArtifacts = MapStore<Record<string, ExxedeArtifactState>>;

export type ExxedeWorkbenchViewType = 'code' | 'preview' | 'terminal' | 'chat' | 'review' | 'debug' | 'test';

export interface ExxedeFileState {
  path: string;
  content: string;
  modified: boolean;
  exists: boolean;
  binary: boolean;
  size: number;
  lastModified: Date;
}

export interface ExxedeLayoutState {
  leftSidebarWidth: number;
  rightSidebarWidth: number;
  isLeftSidebarCollapsed: boolean;
  isRightSidebarCollapsed: boolean;
  isMobileMenuOpen: boolean;
  showMobileChatOverlay: boolean;
}

export class ExxedeWorkbenchStore {
  artifacts: ExxedeArtifacts = import.meta.hot?.data.artifacts ?? map({});

  showWorkbench: WritableAtom<boolean> = import.meta.hot?.data.showWorkbench ?? atom(false);
  currentView: WritableAtom<ExxedeWorkbenchViewType> = import.meta.hot?.data.currentView ?? atom('code');

  // File management
  files: WritableAtom<Record<string, ExxedeFileState>> = import.meta.hot?.data.files ?? atom({});
  selectedFile: WritableAtom<string | undefined> = import.meta.hot?.data.selectedFile ?? atom(undefined);
  unsavedFiles: WritableAtom<Set<string>> = import.meta.hot?.data.unsavedFiles ?? atom(new Set<string>());

  // Terminal
  showTerminal: WritableAtom<boolean> = import.meta.hot?.data.showTerminal ?? atom(false);
  terminalOutput: WritableAtom<string[]> = import.meta.hot?.data.terminalOutput ?? atom([]);

  // Preview
  previewUrl: WritableAtom<string | undefined> = import.meta.hot?.data.previewUrl ?? atom(undefined);
  previewLoading: WritableAtom<boolean> = import.meta.hot?.data.previewLoading ?? atom(false);

  // Project state
  projectName: WritableAtom<string> = import.meta.hot?.data.projectName ?? atom('Mi Proyecto');
  projectDescription: WritableAtom<string> = import.meta.hot?.data.projectDescription ?? atom('');

  // Layout state
  layout: WritableAtom<ExxedeLayoutState> =
    import.meta.hot?.data.layout ??
    atom({
      leftSidebarWidth: 256,
      rightSidebarWidth: 384,
      isLeftSidebarCollapsed: false,
      isRightSidebarCollapsed: false,
      isMobileMenuOpen: false,
      showMobileChatOverlay: false,
    });

  artifactIdList: string[] = [];
  modifiedFiles = new Set<string>();

  constructor() {
    if (import.meta.hot) {
      import.meta.hot.data.artifacts = this.artifacts;
      import.meta.hot.data.showWorkbench = this.showWorkbench;
      import.meta.hot.data.currentView = this.currentView;
      import.meta.hot.data.files = this.files;
      import.meta.hot.data.selectedFile = this.selectedFile;
      import.meta.hot.data.unsavedFiles = this.unsavedFiles;
      import.meta.hot.data.showTerminal = this.showTerminal;
      import.meta.hot.data.terminalOutput = this.terminalOutput;
      import.meta.hot.data.previewUrl = this.previewUrl;
      import.meta.hot.data.previewLoading = this.previewLoading;
      import.meta.hot.data.projectName = this.projectName;
      import.meta.hot.data.projectDescription = this.projectDescription;
      import.meta.hot.data.layout = this.layout;
    }

    // Don't initialize WebContainer during SSR - it will be handled by the shared webContainerManager
  }

  // WebContainer initialization removed - using shared webContainerManager instance

  // Workbench management
  setShowWorkbench(show: boolean) {
    this.showWorkbench.set(show);
    logger.debug(`Workbench ${show ? 'mostrado' : 'ocultado'}`);
  }

  setCurrentView(view: ExxedeWorkbenchViewType) {
    this.currentView.set(view);
    logger.debug(`Vista cambiada a: ${view}`);
  }

  // File management
  async updateFile(filePath: string, content: string): Promise<void> {
    try {
      const currentFiles = this.files.get();
      const fileState: ExxedeFileState = {
        path: filePath,
        content,
        modified: true,
        exists: true,
        binary: false,
        size: content.length,
        lastModified: new Date(),
      };

      this.files.set({
        ...currentFiles,
        [filePath]: fileState,
      });

      // Mark as unsaved
      const unsaved = new Set(this.unsavedFiles.get());
      unsaved.add(filePath);
      this.unsavedFiles.set(unsaved);

      logger.debug(`Archivo actualizado: ${filePath}`);
    } catch (error) {
      logger.error(`Error actualizando archivo ${filePath}:`, error);
    }
  }

  async saveFile(filePath: string): Promise<void> {
    try {
      const currentFiles = this.files.get();
      const fileState = currentFiles[filePath];

      if (!fileState) {
        logger.warn(`Archivo no encontrado para guardar: ${filePath}`);
        return;
      }

      // Write to WebContainer using shared manager
      await webContainerManager.writeFile(filePath, fileState.content);

      // Update state
      this.files.set({
        ...currentFiles,
        [filePath]: {
          ...fileState,
          modified: false,
        },
      });

      // Remove from unsaved
      const unsaved = new Set(this.unsavedFiles.get());
      unsaved.delete(filePath);
      this.unsavedFiles.set(unsaved);

      logger.debug(`Archivo guardado: ${filePath}`);
    } catch (error) {
      logger.error(`Error guardando archivo ${filePath}:`, error);
      throw error;
    }
  }

  async saveAllFiles(): Promise<void> {
    const unsaved = Array.from(this.unsavedFiles.get());

    for (const filePath of unsaved) {
      await this.saveFile(filePath);
    }

    logger.debug(`Guardados ${unsaved.length} archivos`);
  }

  removeFile(filePath: string) {
    const currentFiles = this.files.get();
    const { [filePath]: removed, ...remainingFiles } = currentFiles;
    this.files.set(remainingFiles);

    // Remove from unsaved files
    const unsaved = new Set(this.unsavedFiles.get());
    unsaved.delete(filePath);
    this.unsavedFiles.set(unsaved);

    logger.debug(`Archivo eliminado: ${filePath}`);
  }

  setSelectedFile(filePath: string | undefined) {
    this.selectedFile.set(filePath);
    logger.debug(`Archivo seleccionado: ${filePath}`);
  }

  // Terminal management
  setShowTerminal(show: boolean) {
    this.showTerminal.set(show);
    logger.debug(`Terminal ${show ? 'mostrado' : 'ocultado'}`);
  }

  addTerminalOutput(output: string) {
    const currentOutput = this.terminalOutput.get();
    this.terminalOutput.set([...currentOutput, output]);
  }

  clearTerminalOutput() {
    this.terminalOutput.set([]);
  }

  // Preview management
  setPreviewUrl(url: string | undefined) {
    this.previewUrl.set(url);
    logger.debug(`URL de vista previa: ${url}`);
  }

  setPreviewLoading(loading: boolean) {
    this.previewLoading.set(loading);
  }

  // Artifact management
  addArtifact({ messageId, title, id, type }: ArtifactCallbackData) {
    const artifact = this.#getArtifact(messageId);

    if (artifact) {
      return;
    }

    if (!this.artifactIdList.includes(messageId)) {
      this.artifactIdList.push(messageId);
    }

    const now = new Date();
    this.artifacts.setKey(messageId, {
      id,
      title,
      type,
      closed: false,
      created: now,
      modified: now,
      runner: new ExxedeActionRunner(),
    });

    this.setShowWorkbench(true);
    this.setProjectName(title);

    logger.debug(`Artefacto agregado: ${title} (${id})`);
  }

  updateArtifact({ messageId }: ArtifactCallbackData, state: Partial<ExxedeArtifactUpdateState>) {
    const artifact = this.#getArtifact(messageId);

    if (!artifact) {
      return;
    }

    this.artifacts.setKey(messageId, {
      ...artifact,
      ...state,
      modified: new Date(),
    });

    logger.debug(`Artefacto actualizado: ${messageId}`);
  }

  async addAction(data: ActionCallbackData) {
    const { messageId } = data;
    const artifact = this.#getArtifact(messageId);

    if (!artifact) {
      unreachable('Artefacto no encontrado');
    }

    await artifact.runner.addAction(data);
    logger.debug(`Acción agregada: ${data.action.type}`);
  }

  async runAction(data: ActionCallbackData, isStreaming: boolean = false) {
    const { messageId } = data;
    const artifact = this.#getArtifact(messageId);

    if (!artifact) {
      unreachable('Artefacto no encontrado');
    }

    const result = await artifact.runner.runAction(data, isStreaming);

    if (result.success) {
      // Handle successful action
      if (data.action.type === 'file') {
        await this.updateFile(data.action.filePath, data.action.content);

        // If this is the first file, select it
        if (!this.selectedFile.get()) {
          this.setSelectedFile(data.action.filePath);
        }
      }
    } else {
      logger.error(`Error ejecutando acción: ${result.error}`);
    }

    return result;
  }

  abortAllActions() {
    const artifacts = this.artifacts.get();
    Object.values(artifacts).forEach((artifact) => {
      artifact.runner.abortAllActions();
    });

    logger.debug('Todas las acciones abortadas');
  }

  // Project management
  setProjectName(name: string) {
    this.projectName.set(name);
    logger.debug(`Nombre del proyecto: ${name}`);
  }

  setProjectDescription(description: string) {
    this.projectDescription.set(description);
  }

  // Layout management
  updateLayout(updates: Partial<ExxedeLayoutState>) {
    const currentLayout = this.layout.get();
    this.layout.set({ ...currentLayout, ...updates });
    logger.debug('Layout actualizado:', updates);
  }

  setLeftSidebarWidth(width: number) {
    this.updateLayout({ leftSidebarWidth: width });
  }

  setRightSidebarWidth(width: number) {
    this.updateLayout({ rightSidebarWidth: width });
  }

  toggleLeftSidebar() {
    const currentLayout = this.layout.get();
    this.updateLayout({ isLeftSidebarCollapsed: !currentLayout.isLeftSidebarCollapsed });
  }

  toggleRightSidebar() {
    const currentLayout = this.layout.get();
    this.updateLayout({ isRightSidebarCollapsed: !currentLayout.isRightSidebarCollapsed });
  }

  toggleMobileMenu() {
    const currentLayout = this.layout.get();
    this.updateLayout({ isMobileMenuOpen: !currentLayout.isMobileMenuOpen });
  }

  setMobileChatOverlay(show: boolean) {
    this.updateLayout({ showMobileChatOverlay: show });
  }

  // Utility methods
  get firstArtifact(): ExxedeArtifactState | undefined {
    return this.#getArtifact(this.artifactIdList[0]);
  }

  get filesCount(): number {
    return Object.keys(this.files.get()).length;
  }

  getFileModifications() {
    const files = this.files.get();
    const modifications: Record<string, string> = {};

    Object.values(files).forEach((file) => {
      if (file.modified) {
        modifications[file.path] = file.content;
      }
    });

    return Object.keys(modifications).length > 0 ? modifications : undefined;
  }

  resetAllFileModifications() {
    this.modifiedFiles.clear();
    this.unsavedFiles.set(new Set());
  }

  #getArtifact(id: string): ExxedeArtifactState | undefined {
    const artifacts = this.artifacts.get();
    return artifacts[id];
  }
}

export const exxedeWorkbenchStore = new ExxedeWorkbenchStore();

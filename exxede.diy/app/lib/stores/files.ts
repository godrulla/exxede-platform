import { atom } from 'nanostores';

// Files Store for Exxede.diy
export interface FileMap {
  [path: string]: {
    content: string;
    type: 'file' | 'folder';
    modified: boolean;
    size?: number;
    lastModified?: Date;
    encoding?: string;
    language?: string;
    binary?: boolean;
  };
}

export interface FileChange {
  path: string;
  type: 'created' | 'modified' | 'deleted' | 'renamed';
  timestamp: Date;
  oldPath?: string; // For renames
  content?: string;
}

export interface FileWatcher {
  id: string;
  pattern: string;
  callback: (change: FileChange) => void;
}

export interface FilesState {
  files: FileMap;
  changes: FileChange[];
  watchers: FileWatcher[];
  selectedFiles: string[];
  clipboardFiles: {
    paths: string[];
    operation: 'copy' | 'cut';
  } | null;
  searchResults: string[];
  isWatching: boolean;
}

// Default files state
const defaultFilesState: FilesState = {
  files: {},
  changes: [],
  watchers: [],
  selectedFiles: [],
  clipboardFiles: null,
  searchResults: [],
  isWatching: false,
};

// Store atom
export const filesStore = atom<FilesState>(defaultFilesState);

// File operations
export function createFile(path: string, content: string = '', language?: string): void {
  const state = filesStore.get();
  const now = new Date();

  const file = {
    content,
    type: 'file' as const,
    modified: false,
    size: content.length,
    lastModified: now,
    language: language || detectLanguageFromPath(path),
    binary: isBinaryFile(path),
  };

  const change: FileChange = {
    path,
    type: 'created',
    timestamp: now,
    content,
  };

  filesStore.set({
    ...state,
    files: {
      ...state.files,
      [path]: file,
    },
    changes: [...state.changes, change],
  });

  notifyWatchers(change);
}

export function createFolder(path: string): void {
  const state = filesStore.get();
  const now = new Date();

  const folder = {
    content: '',
    type: 'folder' as const,
    modified: false,
    lastModified: now,
  };

  const change: FileChange = {
    path,
    type: 'created',
    timestamp: now,
  };

  filesStore.set({
    ...state,
    files: {
      ...state.files,
      [path]: folder,
    },
    changes: [...state.changes, change],
  });

  notifyWatchers(change);
}

export function updateFile(path: string, content: string): void {
  const state = filesStore.get();
  const existing = state.files[path];

  if (!existing || existing.type !== 'file') {
    return;
  }

  const now = new Date();
  const file = {
    ...existing,
    content,
    modified: true,
    size: content.length,
    lastModified: now,
  };

  const change: FileChange = {
    path,
    type: 'modified',
    timestamp: now,
    content,
  };

  filesStore.set({
    ...state,
    files: {
      ...state.files,
      [path]: file,
    },
    changes: [...state.changes, change],
  });

  notifyWatchers(change);
}

export function deleteFile(path: string): void {
  const state = filesStore.get();

  if (!state.files[path]) {
    return;
  }

  const now = new Date();
  const newFiles = { ...state.files };
  delete newFiles[path];

  // Also delete any child files/folders
  const childPaths = Object.keys(newFiles).filter((p) => p.startsWith(path + '/'));
  childPaths.forEach((childPath) => {
    delete newFiles[childPath];
  });

  const change: FileChange = {
    path,
    type: 'deleted',
    timestamp: now,
  };

  filesStore.set({
    ...state,
    files: newFiles,
    changes: [...state.changes, change],
    selectedFiles: state.selectedFiles.filter((p) => p !== path),
  });

  notifyWatchers(change);
}

export function renameFile(oldPath: string, newPath: string): void {
  const state = filesStore.get();
  const file = state.files[oldPath];

  if (!file) {
    return;
  }

  const now = new Date();
  const newFiles = { ...state.files };

  // Update the file at new path
  newFiles[newPath] = {
    ...file,
    lastModified: now,
  };

  // Remove old path
  delete newFiles[oldPath];

  // Update any child paths if it's a folder
  if (file.type === 'folder') {
    const childPaths = Object.keys(newFiles).filter((p) => p.startsWith(oldPath + '/'));
    childPaths.forEach((childPath) => {
      const newChildPath = childPath.replace(oldPath, newPath);
      newFiles[newChildPath] = newFiles[childPath];
      delete newFiles[childPath];
    });
  }

  const change: FileChange = {
    path: newPath,
    type: 'renamed',
    timestamp: now,
    oldPath,
  };

  filesStore.set({
    ...state,
    files: newFiles,
    changes: [...state.changes, change],
    selectedFiles: state.selectedFiles.map((p) => (p === oldPath ? newPath : p)),
  });

  notifyWatchers(change);
}

export function markFileSaved(path: string): void {
  const state = filesStore.get();
  const file = state.files[path];

  if (!file) {
    return;
  }

  filesStore.set({
    ...state,
    files: {
      ...state.files,
      [path]: {
        ...file,
        modified: false,
      },
    },
  });
}

// File selection
export function selectFile(path: string): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    selectedFiles: [path],
  });
}

export function selectFiles(paths: string[]): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    selectedFiles: paths,
  });
}

export function toggleFileSelection(path: string): void {
  const state = filesStore.get();
  const isSelected = state.selectedFiles.includes(path);

  filesStore.set({
    ...state,
    selectedFiles: isSelected ? state.selectedFiles.filter((p) => p !== path) : [...state.selectedFiles, path],
  });
}

export function clearSelection(): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    selectedFiles: [],
  });
}

// Clipboard operations
export function copyFiles(paths: string[]): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    clipboardFiles: {
      paths,
      operation: 'copy',
    },
  });
}

export function cutFiles(paths: string[]): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    clipboardFiles: {
      paths,
      operation: 'cut',
    },
  });
}

export function pasteFiles(targetDir: string): void {
  const state = filesStore.get();

  if (!state.clipboardFiles) {
    return;
  }

  const { paths, operation } = state.clipboardFiles;

  paths.forEach((sourcePath) => {
    const fileName = sourcePath.split('/').pop() || '';
    const targetPath = `${targetDir}/${fileName}`;
    const file = state.files[sourcePath];

    if (!file) {
      return;
    }

    if (operation === 'copy') {
      createFile(targetPath, file.content, file.language);
    } else if (operation === 'cut') {
      renameFile(sourcePath, targetPath);
    }
  });

  if (operation === 'cut') {
    filesStore.set({
      ...filesStore.get(),
      clipboardFiles: null,
    });
  }
}

// File search
export function searchFiles(query: string): string[] {
  const state = filesStore.get();
  const results: string[] = [];

  Object.entries(state.files).forEach(([path, file]) => {
    if (file.type === 'file') {
      // Search in file name
      if (path.toLowerCase().includes(query.toLowerCase())) {
        results.push(path);
      }
      // Search in file content
      else if (file.content.toLowerCase().includes(query.toLowerCase())) {
        results.push(path);
      }
    }
  });

  const newState = filesStore.get();
  filesStore.set({
    ...newState,
    searchResults: results,
  });

  return results;
}

export function clearSearchResults(): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    searchResults: [],
  });
}

// File watchers
export function addFileWatcher(pattern: string, callback: (change: FileChange) => void): string {
  const state = filesStore.get();
  const id = `watcher_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const watcher: FileWatcher = {
    id,
    pattern,
    callback,
  };

  filesStore.set({
    ...state,
    watchers: [...state.watchers, watcher],
  });

  return id;
}

export function removeFileWatcher(id: string): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    watchers: state.watchers.filter((w) => w.id !== id),
  });
}

function notifyWatchers(change: FileChange): void {
  const state = filesStore.get();

  state.watchers.forEach((watcher) => {
    if (matchPattern(change.path, watcher.pattern)) {
      try {
        watcher.callback(change);
      } catch (error) {
        console.error('File watcher error:', error);
      }
    }
  });
}

// Utility functions
function detectLanguageFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';

  const languageMap: Record<string, string> = {
    js: 'javascript',
    jsx: 'javascriptreact',
    ts: 'typescript',
    tsx: 'typescriptreact',
    py: 'python',
    html: 'html',
    css: 'css',
    scss: 'scss',
    sass: 'sass',
    json: 'json',
    md: 'markdown',
    yml: 'yaml',
    yaml: 'yaml',
    xml: 'xml',
    sql: 'sql',
    sh: 'shellscript',
    bash: 'shellscript',
    php: 'php',
    java: 'java',
    c: 'c',
    cpp: 'cpp',
    cs: 'csharp',
    go: 'go',
    rs: 'rust',
    rb: 'ruby',
    swift: 'swift',
    kt: 'kotlin',
  };

  return languageMap[ext] || 'plaintext';
}

function isBinaryFile(path: string): boolean {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const binaryExtensions = [
    'jpg',
    'jpeg',
    'png',
    'gif',
    'bmp',
    'ico',
    'svg',
    'mp3',
    'mp4',
    'avi',
    'mov',
    'wmv',
    'flv',
    'pdf',
    'doc',
    'docx',
    'xls',
    'xlsx',
    'ppt',
    'pptx',
    'zip',
    'rar',
    '7z',
    'tar',
    'gz',
    'exe',
    'dll',
    'so',
    'dylib',
  ];

  return binaryExtensions.includes(ext);
}

function matchPattern(path: string, pattern: string): boolean {
  // Simple glob pattern matching
  const regex = new RegExp(pattern.replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\./g, '\\.'));

  return regex.test(path);
}

// Bulk operations
export function loadFiles(files: FileMap): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    files: { ...state.files, ...files },
  });
}

export function clearFiles(): void {
  const state = filesStore.get();
  filesStore.set({
    ...state,
    files: {},
    changes: [],
    selectedFiles: [],
    clipboardFiles: null,
    searchResults: [],
  });
}

// Get file info
export function getFile(path: string) {
  const state = filesStore.get();
  return state.files[path] || null;
}

export function getFiles(): FileMap {
  const state = filesStore.get();
  return state.files;
}

export function getModifiedFiles(): string[] {
  const state = filesStore.get();
  return Object.entries(state.files)
    .filter(([_, file]) => file.modified)
    .map(([path]) => path);
}

export function hasUnsavedChanges(): boolean {
  return getModifiedFiles().length > 0;
}

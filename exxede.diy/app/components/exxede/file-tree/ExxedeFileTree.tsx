import React, { useState, useCallback } from 'react';
import { useStore } from '@nanostores/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Folder, FolderOpen, FileText, Code, Image, Settings, Plus } from 'lucide-react';
import { exxedeWorkbenchStore } from '~/lib/stores/exxede-workbench';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  size?: number;
  modified?: Date;
  expanded?: boolean;
}

interface ExxedeFileTreeProps {
  files?: Record<string, any>;
  onFileSelect?: (filePath: string) => void;
  onFileCreate?: (filePath: string) => void;
  onFileUpdate?: (filePath: string, content: string) => void;
  onFileDelete?: (filePath: string) => void;
  onFolderCreate?: (folderPath: string) => void;
  loading?: boolean;
  operationInProgress?: string; // File path that's being operated on
}

export function ExxedeFileTree({
  files,
  onFileSelect,
  onFileCreate,
  onFileUpdate,
  onFileDelete,
  onFolderCreate,
  loading = false,
  operationInProgress,
}: ExxedeFileTreeProps) {
  const { language, t } = useLanguage();
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['/project']));
  const [selectedPath, setSelectedPath] = useState<string | null>(null);

  const storeFiles = useStore(exxedeWorkbenchStore.files);
  const selectedFile = useStore(exxedeWorkbenchStore.selectedFile);
  const unsavedFiles = useStore(exxedeWorkbenchStore.unsavedFiles);

  const allFiles = files || storeFiles;

  const getFileIcon = (fileName: string, isFolder: boolean, isExpanded: boolean = false) => {
    if (isFolder) {
      return isExpanded ? (
        <FolderOpen className="text-blue-600" size={16} />
      ) : (
        <Folder className="text-blue-600" size={16} />
      );
    }

    const ext = fileName.split('.').pop()?.toLowerCase();

    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return <Code className="text-yellow-600" size={16} />;
      case 'html':
        return <FileText className="text-orange-600" size={16} />;
      case 'css':
      case 'scss':
      case 'sass':
        return <FileText className="text-blue-600" size={16} />;
      case 'json':
        return <Settings className="text-green-600" size={16} />;
      case 'md':
        return <FileText className="text-purple-600" size={16} />;
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
        return <Image className="text-pink-600" size={16} />;
      default:
        return <FileText className="text-gray-600" size={16} />;
    }
  };

  const buildFileTree = useCallback(
    (files: Record<string, any>): FileNode[] => {
      const tree: FileNode[] = [];
      const folders: Record<string, FileNode> = {};

      // First pass: create all folders
      Object.keys(files).forEach((path) => {
        const parts = path.split('/').filter((p) => p);
        let currentPath = '';

        parts.forEach((part, index) => {
          const parentPath = currentPath;
          currentPath = currentPath ? `${currentPath}/${part}` : part;

          if (index === parts.length - 1) {
            // This is a file
            const fileNode: FileNode = {
              name: part,
              path,
              type: 'file',
              size: files[path]?.size || 0,
              modified: files[path]?.lastModified || new Date(),
            };

            if (parentPath && folders[parentPath]) {
              folders[parentPath].children = folders[parentPath].children || [];
              folders[parentPath].children.push(fileNode);
            } else {
              tree.push(fileNode);
            }
          } else {
            // This is a folder
            if (!folders[currentPath]) {
              const folderNode: FileNode = {
                name: part,
                path: currentPath,
                type: 'folder',
                children: [],
                expanded: expandedFolders.has(currentPath),
              };

              folders[currentPath] = folderNode;

              if (parentPath && folders[parentPath]) {
                folders[parentPath].children = folders[parentPath].children || [];
                folders[parentPath].children.push(folderNode);
              } else {
                tree.push(folderNode);
              }
            }
          }
        });
      });

      // Sort: folders first, then files
      const sortNodes = (nodes: FileNode[]): FileNode[] => {
        return nodes.sort((a, b) => {
          if (a.type !== b.type) {
            return a.type === 'folder' ? -1 : 1;
          }

          return a.name.localeCompare(b.name);
        });
      };

      const sortTree = (nodes: FileNode[]): FileNode[] => {
        return sortNodes(nodes).map((node) => ({
          ...node,
          children: node.children ? sortTree(node.children) : undefined,
        }));
      };

      return sortTree(tree);
    },
    [expandedFolders],
  );

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders((prev) => {
      const newSet = new Set(prev);

      if (newSet.has(folderPath)) {
        newSet.delete(folderPath);
      } else {
        newSet.add(folderPath);
      }

      return newSet;
    });
  };

  const handleFileClick = (filePath: string) => {
    setSelectedPath(filePath);
    exxedeWorkbenchStore.setSelectedFile(filePath);
    onFileSelect?.(filePath);
  };

  const handleCreateFile = (folderPath: string) => {
    const fileName = prompt(language === 'es' ? 'Nombre del archivo:' : 'File name:');

    if (fileName) {
      const filePath = folderPath ? `${folderPath}/${fileName}` : fileName;
      onFileCreate?.(filePath);
    }
  };

  const handleCreateFileTouch = (folderPath: string, event: React.TouchEvent) => {
    event.preventDefault();
    event.stopPropagation();
    handleCreateFile(folderPath);
  };

  const handleCreateFolder = (parentPath: string) => {
    const folderName = prompt(language === 'es' ? 'Nombre de la carpeta:' : 'Folder name:');

    if (folderName) {
      const folderPath = parentPath ? `${parentPath}/${folderName}` : folderName;
      onFolderCreate?.(folderPath);
    }
  };

  const renderFileNode = (node: FileNode, depth: number = 0) => {
    const isSelected = selectedFile === node.path;
    const isUnsaved = unsavedFiles.has(node.path);
    const isExpanded = node.type === 'folder' && node.expanded;
    const isOperationInProgress = operationInProgress === node.path;

    return (
      <div key={node.path}>
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className={`flex items-center py-1 px-2 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer transition-colors ${
            isSelected ? 'bg-purple-100 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300' : ''
          } ${isOperationInProgress ? 'opacity-50' : ''}`}
          style={{ paddingLeft: `${8 + depth * 16}px` }}
          onClick={() => {
            if (isOperationInProgress) {
              return;
            }

            if (node.type === 'folder') {
              toggleFolder(node.path);
            } else {
              handleFileClick(node.path);
            }
          }}
        >
          {getFileIcon(node.name, node.type === 'folder', isExpanded)}

          <span className="ml-2 text-sm flex-1 truncate">{node.name}</span>

          {/* Status indicators */}
          <div className="flex items-center gap-1 ml-2">
            {isOperationInProgress && (
              <div className="w-3 h-3 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
            )}

            {node.type === 'file' && isUnsaved && !isOperationInProgress && (
              <span className="w-2 h-2 bg-yellow-500 rounded-full" title="Archivo no guardado" />
            )}

            {node.type === 'file' && isSelected && !isUnsaved && !isOperationInProgress && (
              <span className="w-2 h-2 bg-green-500 rounded-full" title="Archivo guardado" />
            )}
          </div>

          {node.type === 'folder' && !isOperationInProgress && (
            <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 ml-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCreateFile(node.path);
                }}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                title={language === 'es' ? 'Crear archivo' : 'Create file'}
              >
                <Plus size={12} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleCreateFolder(node.path);
                }}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                title={language === 'es' ? 'Crear carpeta' : 'Create folder'}
              >
                <Folder size={12} />
              </button>
            </div>
          )}
        </motion.div>

        <AnimatePresence>
          {node.type === 'folder' && isExpanded && node.children && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
            >
              {node.children.map((child) => renderFileNode(child, depth + 1))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const fileTree = buildFileTree(allFiles);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white">
            {language === 'es' ? 'Explorador' : 'Explorer'}
          </h3>
          {loading && (
            <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => handleCreateFile('')}
            disabled={loading}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            title={language === 'es' ? 'Crear archivo' : 'Create file'}
          >
            <Plus size={14} />
          </button>
          <button
            onClick={() => handleCreateFolder('')}
            disabled={loading}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            title={language === 'es' ? 'Crear carpeta' : 'Create folder'}
          >
            <Folder size={14} />
          </button>
        </div>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-auto p-2">
        {loading && fileTree.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <div className="w-8 h-8 border-4 border-gray-300 border-t-purple-500 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm">{language === 'es' ? 'Cargando archivos...' : 'Loading files...'}</p>
          </div>
        ) : fileTree.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <FileText size={48} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">{language === 'es' ? 'No hay archivos aún' : 'No files yet'}</p>
            <p className="text-xs mt-1">
              {language === 'es'
                ? 'Comienza creando un proyecto con el chat'
                : 'Start by creating a project with the chat'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">{fileTree.map((node) => renderFileNode(node))}</div>
        )}
      </div>

      {/* Footer */}
      <div className="p-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {Object.keys(allFiles).length} {language === 'es' ? 'archivos' : 'files'}
        </div>
      </div>
    </div>
  );
}

import { useState, useCallback, useRef } from 'react';
import { webContainerManager } from '~/lib/web-container/manager';
import { PathResolver } from '~/utils/path-resolver';

interface FileNode {
  name: string;
  type: 'file' | 'folder';
  content?: string;
  children?: FileNode[];
  path: string;
  expanded?: boolean;
}

export function useFileSystem() {
  const [files, setFiles] = useState<FileNode[]>([
    {
      name: 'project',
      type: 'folder',
      path: '',
      expanded: true,
      children: [],
    },
  ]);
  const [selectedFile, setSelectedFile] = useState<FileNode | null>(null);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [openTabs, setOpenTabs] = useState<FileNode[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileOperationQueueRef = useRef<Map<string, Promise<any>>>(new Map());

  const updateFileTree = (
    currentFiles: FileNode[],
    filePath: string,
    fileContent?: string,
    operationType: 'add' | 'update' | 'delete' = 'update',
  ) => {
    const normalizedPath = PathResolver.normalizePath(filePath);
    const pathParts = normalizedPath.split('/').filter((part) => part !== '');

    if (pathParts.length === 0) {
      return currentFiles;
    }

    const newFiles = JSON.parse(JSON.stringify(currentFiles));

    const traverse = (nodes: FileNode[], parts: string[], currentPath: string): FileNode[] => {
      const [head, ...tail] = parts;

      if (!head) {
        return nodes;
      }

      let node = nodes.find((n) => n.name === head);
      const fullPath = `${currentPath}/${head}`;

      if (tail.length === 0) {
        if (operationType === 'delete') {
          return nodes.filter((n) => n.name !== head);
        } else {
          if (node) {
            if (node.type === 'file' && fileContent !== undefined) {
              node.content = fileContent;
            }

            return nodes;
          } else {
            const newNode: FileNode = {
              name: head,
              type: fileContent !== undefined ? 'file' : 'folder',
              path: fullPath,
              children: fileContent !== undefined ? undefined : [],
              expanded: true,
            };
            nodes.push(newNode);
            nodes.sort((a, b) => {
              if (a.type === 'folder' && b.type === 'file') {
                return -1;
              }

              if (a.type === 'file' && b.type === 'folder') {
                return 1;
              }

              return a.name.localeCompare(b.name);
            });

            return nodes;
          }
        }
      } else {
        // This else correctly pairs with if (tail.length === 0)
        if (!node) {
          node = {
            name: head,
            type: 'folder',
            path: fullPath,
            children: [],
            expanded: true,
          };
          nodes.push(node);
          nodes.sort((a, b) => {
            if (a.type === 'folder' && b.type === 'file') {
              return -1;
            }

            if (a.type === 'file' && b.type === 'folder') {
              return 1;
            }

            return a.name.localeCompare(b.name);
          });
        }

        if (node.type === 'folder') {
          node.children = traverse(node.children || [], tail, fullPath);
        }

        return nodes;
      }
    };

    const projectRootNode = newFiles.find((node) => node.name === 'project' && (node.path === '/' || node.path === ''));

    if (projectRootNode) {
      projectRootNode.children = traverse(projectRootNode.children || [], pathParts, projectRootNode.path);
    }

    return newFiles;
  };

  const toggleFolder = (path: string) => {
    const update = (nodes: FileNode[]): FileNode[] => {
      return nodes.map((node) => {
        if (node.path === path && node.type === 'folder') {
          return { ...node, expanded: !node.expanded };
        }

        if (node.children) {
          return { ...node, children: update(node.children) };
        }

        return node;
      });
    };
    setFiles(update(files));
  };

  const openFile = useCallback(
    async (file: FileNode) => {
      if (file.type === 'file') {
        setSelectedFile(file);
        setActiveTab(file.path);

        if (!openTabs.find((tab) => tab.path === file.path)) {
          setOpenTabs((prev) => [...prev, file]);
        }

        // Check if we're already loading this file
        const existingOperation = fileOperationQueueRef.current.get(file.path);

        if (existingOperation) {
          return existingOperation;
        }

        // Load file content from WebContainer with caching
        const loadOperation = (async () => {
          try {
            const content = await webContainerManager.readFile(file.path);
            const updatedFile = { ...file, content };
            setSelectedFile(updatedFile);

            // Update the file in the openTabs array
            setOpenTabs((prev) => prev.map((tab) => (tab.path === file.path ? updatedFile : tab)));

            return updatedFile;
          } catch (error) {
            console.error('Failed to read file:', error);

            const errorFile = {
              ...file,
              content: `// Error loading file: ${error instanceof Error ? error.message : 'Unknown error'}`,
            };
            setSelectedFile(errorFile);

            // Update the file in the openTabs array with error content
            setOpenTabs((prev) => prev.map((tab) => (tab.path === file.path ? errorFile : tab)));

            return errorFile;
          } finally {
            fileOperationQueueRef.current.delete(file.path);
          }
        })();

        fileOperationQueueRef.current.set(file.path, loadOperation);

        return loadOperation;
      }
    },
    [openTabs],
  );

  const closeTab = (path: string) => {
    setOpenTabs((prev) => prev.filter((tab) => tab.path !== path));

    if (activeTab === path) {
      const remainingTabs = openTabs.filter((tab) => tab.path !== path);

      if (remainingTabs.length > 0) {
        const newActiveTab = remainingTabs[remainingTabs.length - 1];
        setActiveTab(newActiveTab.path);
        setSelectedFile(newActiveTab);
      } else {
        setActiveTab(null);
        setSelectedFile(null);
      }
    }
  };

  // Function to load file tree from WebContainer with performance optimizations
  const loadFileTreeFromContainer = useCallback(async (): Promise<void> => {
    if (isLoading) {
      return; // Prevent concurrent loading
    }

    setIsLoading(true);

    try {
      // Import webContainerManager to scan the actual file system
      const { webContainerManager } = await import('~/lib/web-container/manager');

      // Get the WebContainer instance
      const container = await webContainerManager.getContainer();

      if (!container) {
        console.warn('WebContainer not available for file scanning');
        return;
      }

      // Recursively scan directory structure with batching
      const scanDirectory = async (
        dirPath: string = '',
        maxDepth: number = 10,
      ): Promise<{ path: string; type: 'file' | 'folder' }[]> => {
        if (maxDepth <= 0) {
          return [];
        }

        const results: { path: string; type: 'file' | 'folder' }[] = [];

        try {
          const entries = await container.fs.readdir(dirPath || '.', { withFileTypes: true });

          // Process entries in batches to avoid overwhelming the system
          const batchSize = 20;

          for (let i = 0; i < entries.length; i += batchSize) {
            const batch = entries.slice(i, i + batchSize);

            await Promise.all(
              batch.map(async (entry) => {
                const fullPath = dirPath ? `${dirPath}/${entry.name}` : entry.name;

                // Skip hidden files, node_modules, and other unnecessary directories
                if (
                  entry.name.startsWith('.') ||
                  entry.name === 'node_modules' ||
                  entry.name === 'dist' ||
                  entry.name === 'build'
                ) {
                  return;
                }

                if (entry.isDirectory()) {
                  results.push({ path: fullPath, type: 'folder' });

                  // Recursively scan subdirectories with depth limit
                  const subResults = await scanDirectory(fullPath, maxDepth - 1);
                  results.push(...subResults);
                } else if (entry.isFile()) {
                  results.push({ path: fullPath, type: 'file' });
                }
              }),
            );
          }
        } catch (error) {
          console.warn(`Failed to scan directory ${dirPath}:`, error);
        }

        return results;
      };

      // Scan the WebContainer file system
      const scannedFiles = await scanDirectory();

      const newFiles: FileNode[] = [
        {
          name: 'project',
          type: 'folder',
          path: '',
          expanded: true,
          children: [],
        },
      ];

      // Build file tree structure from scanned files
      for (const file of scannedFiles) {
        updateFileTree(newFiles, file.path, '', 'add');
      }

      setFiles(newFiles);
      console.log('File tree loaded from WebContainer with', scannedFiles.length, 'files');
    } catch (error) {
      console.error('Failed to load file tree from WebContainer:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, updateFileTree]);

  // Debounced refresh function to prevent excessive updates
  const refreshFileTree = useCallback(async () => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(async () => {
      await loadFileTreeFromContainer();
    }, 300); // 300ms debounce
  }, [loadFileTreeFromContainer]);

  return {
    files,
    setFiles,
    selectedFile,
    activeTab,
    openTabs,
    isLoading,
    updateFileTree,
    refreshFileTree,
    loadFileTreeFromContainer,
    toggleFolder,
    openFile,
    closeTab,
  };
}

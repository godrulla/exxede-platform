import React, { useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { workbenchStore } from '~/lib/stores/workbench';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface WorkbenchProps {
  chatStarted: boolean;
  isStreaming: boolean;
}

export function Workbench({ chatStarted, isStreaming }: WorkbenchProps) {
  const { language } = useLanguage();
  const showWorkbench = useStore(workbenchStore.showWorkbench);
  const currentView = useStore(workbenchStore.currentView);
  const files = useStore(workbenchStore.files);

  // Load file tree when workbench becomes visible
  useEffect(() => {
    if (showWorkbench) {
      // Load the file tree from WebContainer
      workbenchStore.files.get(); // This triggers the file loading
    }
  }, [showWorkbench]);

  if (!showWorkbench) return null;

  return (
    <div className="w-1/2 h-full bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {language === 'es' ? 'Espacio de Trabajo' : 'Workspace'}
          </h2>
        </div>
        
        <div className="flex items-center gap-1">
          <button
            onClick={() => workbenchStore.currentView.set('code')}
            className={`px-3 py-1 text-sm rounded ${
              currentView === 'code'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {language === 'es' ? 'Código' : 'Code'}
          </button>
          <button
            onClick={() => workbenchStore.currentView.set('preview')}
            className={`px-3 py-1 text-sm rounded ${
              currentView === 'preview'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {language === 'es' ? 'Vista Previa' : 'Preview'}
          </button>
          <button
            onClick={() => workbenchStore.setShowWorkbench(false)}
            className="ml-2 p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            ×
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {currentView === 'code' ? (
          <div className="h-full flex flex-col">
            {/* File Tree */}
            <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
              <div className="p-3">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  {language === 'es' ? 'Archivos' : 'Files'}
                </h3>
                {Object.keys(files).length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {language === 'es' ? 'No hay archivos aún' : 'No files yet'}
                  </p>
                ) : (
                  <div className="space-y-1">
                    {Object.entries(files).map(([path, file]) => (
                      <div
                        key={path}
                        className="text-sm text-gray-600 dark:text-gray-400 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer"
                      >
                        {path.replace(/^\/home\/project\//, '')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Editor Area */}
            <div className="flex-1 p-4">
              <div className="h-full bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                <p className="text-gray-500 dark:text-gray-400">
                  {language === 'es' ? 'Selecciona un archivo para editar' : 'Select a file to edit'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Preview */
          <div className="h-full p-4">
            <div className="h-full bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <p className="text-gray-500 dark:text-gray-400">
                {language === 'es' ? 'Vista previa no disponible' : 'Preview not available'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
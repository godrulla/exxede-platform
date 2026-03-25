import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useStore } from '@nanostores/react';
import { motion } from 'framer-motion';
import { Save, FileText, Code, Eye, EyeOff } from 'lucide-react';
import { exxedeWorkbenchStore } from '~/lib/stores/exxede-workbench';
import { useLanguage } from '~/lib/hooks/useLanguage';

// CodeMirror imports
import * as Y from 'yjs';
import { EditorView, keymap } from '@codemirror/view';
import { EditorState, Compartment } from '@codemirror/state';
import { basicSetup } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { php } from '@codemirror/lang-php';
import { python } from '@codemirror/lang-python';
import { rust } from '@codemirror/lang-rust';
import { sql } from '@codemirror/lang-sql';
import { xml } from '@codemirror/lang-xml';
import { yaml } from '@codemirror/lang-yaml';
import { go } from '@codemirror/lang-go';
import { vue } from '@codemirror/lang-vue';
import { sass } from '@codemirror/lang-sass';
import { wast } from '@codemirror/lang-wast';

// Y.js imports
import { yjsClient } from '~/lib/websocket/client';
import { yCollab } from 'y-codemirror.next';
import { undo, redo } from '@codemirror/commands';
import { Awareness } from 'y-protocols/awareness';

interface ExxedeEditorProps {
  filePath?: string;
  content?: string;
  onContentChange?: (content: string) => void;
  onSave?: (filePath: string, content: string) => void;
  readOnly?: boolean;
}

export function ExxedeEditor({
  filePath,
  content: initialContent = '',
  onContentChange,
  onSave,
  readOnly = false,
}: ExxedeEditorProps) {
  const { language, t } = useLanguage();
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const languageCompartment = useRef(new Compartment());
  const [isModified, setIsModified] = useState(false);

  const files = useStore(exxedeWorkbenchStore.files);
  const selectedFile = useStore(exxedeWorkbenchStore.selectedFile);
  const unsavedFiles = useStore(exxedeWorkbenchStore.unsavedFiles);

  const yText = yjsClient.getText(filePath || 'untitled');

  const getLanguageName = useCallback(() => {
    if (!filePath) return 'JavaScript';
    
    const ext = filePath.split('.').pop()?.toLowerCase();
    
    switch (ext) {
      case 'js':
      case 'jsx':
        return 'JavaScript';
      case 'ts':
      case 'tsx':
        return 'TypeScript';
      case 'html':
        return 'HTML';
      case 'css':
        return 'CSS';
      case 'json':
        return 'JSON';
      case 'md':
        return 'Markdown';
      case 'cpp':
      case 'c':
        return 'C++';
      case 'java':
        return 'Java';
      case 'php':
        return 'PHP';
      case 'py':
        return 'Python';
      case 'rs':
        return 'Rust';
      case 'sql':
        return 'SQL';
      case 'xml':
        return 'XML';
      case 'yml':
      case 'yaml':
        return 'YAML';
      case 'go':
        return 'Go';
      case 'vue':
        return 'Vue';
      case 'scss':
      case 'sass':
        return 'Sass';
      default:
        return 'Plain Text';
    }
  }, [filePath]);

  const getLanguageExtension = useCallback(() => {
    if (!filePath) {
      return javascript();
    } // Default to JavaScript

    const ext = filePath.split('.').pop()?.toLowerCase();

    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return javascript();
      case 'html':
        return html();
      case 'css':
        return css();
      case 'json':
        return json();
      case 'md':
        return markdown();
      case 'cpp':
      case 'c':
        return cpp();
      case 'java':
        return java();
      case 'php':
        return php();
      case 'py':
        return python();
      case 'rs':
        return rust();
      case 'sql':
        return sql();
      case 'xml':
        return xml();
      case 'yaml':
      case 'yml':
        return yaml();
      case 'go':
        return go();
      case 'vue':
        return vue();
      case 'sass':
      case 'scss':
        return sass();
      case 'wast':
        return wast();
      default:
        return javascript();
    }
  }, [filePath]);

  useEffect(() => {
    if (!editorRef.current) {
      return;
    }

    // Initialize Y.js client connection for the current file
    yjsClient.connect(filePath || 'untitled');

    const startState = EditorState.create({
      doc: yText.toString(),
      extensions: [
        basicSetup,
        languageCompartment.current.of(getLanguageExtension()),
        yCollab(yText, new Awareness(yjsClient.getDoc())),
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              handleSave();
              return true;
            },
          },
          { key: 'Mod-z', run: undo },
          { key: 'Mod-Shift-z', run: redo },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const newContent = update.state.doc.toString();
            onContentChange?.(newContent);

            if (filePath) {
              exxedeWorkbenchStore.updateFile(filePath, newContent);
              setIsModified(true);
            }
          }
        }),
        EditorView.editable.of(!readOnly),
      ],
    });

    const view = new EditorView({
      state: startState,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      yjsClient.disconnect();
    };
  }, [filePath, readOnly, getLanguageExtension]);

  // Update editor content when initialContent changes (e.g., when a file is loaded from disk)
  useEffect(() => {
    if (viewRef.current && yText.toString() !== initialContent) {
      yText.delete(0, yText.length);
      yText.insert(0, initialContent);
      setIsModified(false);
    }
  }, [initialContent, yText]);

  // Update language extension when filePath changes
  useEffect(() => {
    if (viewRef.current) {
      viewRef.current.dispatch({
        effects: languageCompartment.current.reconfigure(getLanguageExtension()),
      });
    }
  }, [getLanguageExtension]);

  const handleSave = useCallback(async () => {
    if (!filePath) {
      return;
    }

    try {
      await exxedeWorkbenchStore.saveFile(filePath);
      setIsModified(false);
      onSave?.(filePath, yText.toString());
    } catch (error) {
      console.error('Error saving file:', error);
    }
  }, [filePath, onSave, yText]);

  const getFileIcon = () => {
    const lang = getLanguageExtension();

    // This is a simplified icon representation, you might want a more robust solution
    if (lang === javascript()) {
      return <Code className="text-yellow-600" size={16} />;
    }

    if (lang === html()) {
      return <FileText className="text-orange-600" size={16} />;
    }

    if (lang === css()) {
      return <FileText className="text-blue-600" size={16} />;
    }

    if (lang === json()) {
      return <FileText className="text-green-600" size={16} />;
    }

    if (lang === markdown()) {
      return <FileText className="text-purple-600" size={16} />;
    }

    return <FileText className="text-gray-600" size={16} />;
  };

  const isFileUnsaved = filePath && unsavedFiles.has(filePath);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          {getFileIcon()}
          <span className="text-sm font-medium text-gray-900 dark:text-white">
            {filePath ? filePath.split('/').pop() : 'Sin título'}
          </span>
          {isFileUnsaved && <span className="w-2 h-2 bg-yellow-500 rounded-full" title="Archivo no guardado" />}
        </div>

        <div className="flex items-center gap-2">
          {!readOnly && (
            <button
              onClick={handleSave}
              disabled={!isModified && !isFileUnsaved}
              className="flex items-center gap-1 px-3 py-1 bg-purple-600 text-white rounded text-sm hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save size={14} />
              {language === 'es' ? 'Guardar' : 'Save'}
            </button>
          )}
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 flex">
        {/* CodeMirror Editor */}
        <div ref={editorRef} className="flex-1 overflow-hidden" />
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between p-2 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
        <div className="flex items-center gap-4">
          <span>
            {language === 'es' ? 'Líneas:' : 'Lines:'} {yText.toString().split('\n').length}
          </span>
          <span>
            {language === 'es' ? 'Caracteres:' : 'Characters:'} {yText.length}
          </span>
          <span>
            {language === 'es' ? 'Lenguaje:' : 'Language:'} {getLanguageName()}
          </span>
        </div>

        {isModified && <span className="text-yellow-600">{language === 'es' ? 'Modificado' : 'Modified'}</span>}
      </div>
    </div>
  );
}

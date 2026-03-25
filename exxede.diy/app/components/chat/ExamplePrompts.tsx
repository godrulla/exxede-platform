import React from 'react';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface ExamplePromptsProps {
  setInput: (prompt: string) => void;
}

export function ExamplePrompts({ setInput }: ExamplePromptsProps) {
  const { language } = useLanguage();

  const prompts = language === 'es' 
    ? [
        'Crea una aplicación web de tareas con React',
        'Genera un sitio web de portafolio personal',
        'Desarrolla una calculadora interactiva',
        'Construye una página de landing moderna'
      ]
    : [
        'Create a React todo app',
        'Generate a personal portfolio website',
        'Develop an interactive calculator',
        'Build a modern landing page'
      ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
      {prompts.map((prompt, index) => (
        <button
          key={index}
          onClick={() => setInput(prompt)}
          className="p-4 text-left bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        >
          <div className="text-sm text-gray-900 dark:text-white">{prompt}</div>
        </button>
      ))}
    </div>
  );
}
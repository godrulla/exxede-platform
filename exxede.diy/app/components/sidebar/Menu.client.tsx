import React from 'react';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface MenuProps {
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
}

export function Menu({ isMenuOpen, setIsMenuOpen }: MenuProps) {
  const { language } = useLanguage();

  if (!isMenuOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:relative lg:inset-auto lg:z-auto">
      {/* Overlay for mobile */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 lg:hidden"
        onClick={() => setIsMenuOpen(false)}
      />
      
      {/* Sidebar */}
      <div className="relative w-64 h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 shadow-lg lg:shadow-none">
        <div className="p-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {language === 'es' ? 'Menú' : 'Menu'}
          </h2>
          <div className="mt-4 space-y-2">
            <button className="w-full text-left px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
              {language === 'es' ? 'Nuevo Chat' : 'New Chat'}
            </button>
            <button className="w-full text-left px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
              {language === 'es' ? 'Historial' : 'History'}
            </button>
            <button className="w-full text-left px-3 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
              {language === 'es' ? 'Configuración' : 'Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
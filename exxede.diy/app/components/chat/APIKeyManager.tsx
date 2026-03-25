import React, { useState } from 'react';
import { IconButton } from '~/components/ui/IconButton';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type { ProviderInfo } from '~/types/model';

interface APIKeyManagerProps {
  provider: ProviderInfo;
  apiKey: string;
  setApiKey: (key: string) => void;
}

export function APIKeyManager({ provider, apiKey, setApiKey }: APIKeyManagerProps) {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [tempKey, setTempKey] = useState(apiKey);

  const handleSave = () => {
    setApiKey(tempKey);
    setIsOpen(false);
  };

  const hasKey = Boolean(apiKey);

  return (
    <div className="relative">
      <IconButton
        icon={hasKey ? "i-ph:key-fill" : "i-ph:key"}
        onClick={() => setIsOpen(!isOpen)}
        className={hasKey ? 'text-green-600' : 'text-gray-400'}
        title={language === 'es' ? 'Configurar API Key' : 'Configure API Key'}
      />

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-4 z-50">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
            {language === 'es' ? `API Key para ${provider.name}` : `API Key for ${provider.name}`}
          </h3>
          <input
            type="password"
            value={tempKey}
            onChange={(e) => setTempKey(e.target.value)}
            placeholder={language === 'es' ? 'Ingresa tu API key...' : 'Enter your API key...'}
            className="w-full px-3 py-2 border border-gray-200 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          />
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleSave}
              className="px-3 py-1 bg-purple-600 text-white text-sm rounded hover:bg-purple-700"
            >
              {language === 'es' ? 'Guardar' : 'Save'}
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="px-3 py-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm rounded hover:bg-gray-300 dark:hover:bg-gray-500"
            >
              {language === 'es' ? 'Cancelar' : 'Cancel'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
import React, { useState } from 'react';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type { ProviderInfo } from '~/types/model';

interface ModelSelectorProps {
  model: string;
  setModel: (model: string) => void;
  provider: ProviderInfo;
  setProvider: (provider: ProviderInfo) => void;
  providerList: ProviderInfo[];
  apiKeys: Record<string, string>;
}

export function ModelSelector({ 
  model, 
  setModel, 
  provider, 
  setProvider, 
  providerList,
  apiKeys 
}: ModelSelectorProps) {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const handleProviderChange = (newProvider: ProviderInfo) => {
    setProvider(newProvider);
    if (newProvider.models && newProvider.models.length > 0) {
      setModel(newProvider.models[0]);
    }
    setIsOpen(false);
  };

  const handleModelChange = (newModel: string) => {
    setModel(newModel);
    setIsOpen(false);
  };

  const hasApiKey = Boolean(apiKeys[provider.name]);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm ${
          hasApiKey ? 'text-gray-900 dark:text-white' : 'text-gray-400'
        }`}
      >
        <span>{provider.name}</span>
        <span className="text-gray-400">|</span>
        <span>{model}</span>
        <span className="text-gray-400">▼</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-2 z-50">
          <div className="mb-3">
            <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
              {language === 'es' ? 'Proveedor' : 'Provider'}
            </h4>
            {providerList.map((prov) => (
              <button
                key={prov.name}
                onClick={() => handleProviderChange(prov)}
                className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${
                  provider.name === prov.name ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300' : 'text-gray-700 dark:text-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>{prov.name}</span>
                  {apiKeys[prov.name] && (
                    <span className="text-xs text-green-600">✓</span>
                  )}
                </div>
              </button>
            ))}
          </div>

          {provider.models && provider.models.length > 0 && (
            <div>
              <h4 className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                {language === 'es' ? 'Modelo' : 'Model'}
              </h4>
              {provider.models.map((modelName) => (
                <button
                  key={modelName}
                  onClick={() => handleModelChange(modelName)}
                  className={`w-full text-left px-2 py-1 text-sm rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${
                    model === modelName ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300' : 'text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {modelName}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
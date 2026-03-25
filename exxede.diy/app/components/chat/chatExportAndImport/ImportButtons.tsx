import React from 'react';
import { IconButton } from '~/components/ui/IconButton';
import { useLanguage } from '~/lib/hooks/useLanguage';
import type { Message } from 'ai';

interface ImportButtonsProps {
  importChat?: (description: string, messages: Message[]) => Promise<void>;
}

export function ImportButtons({ importChat }: ImportButtonsProps) {
  const { language } = useLanguage();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !importChat) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        await importChat(data.description || 'Imported Chat', data.messages || []);
      } catch (error) {
        console.error('Failed to import chat:', error);
      }
    };
    reader.readAsText(file);
  };

  return (
    <>
      <input
        type="file"
        accept=".json"
        onChange={handleFileSelect}
        className="hidden"
        id="import-chat"
      />
      <label htmlFor="import-chat">
        <IconButton
          icon="i-ph:upload"
          onClick={() => {}}
          className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          title={language === 'es' ? 'Importar chat' : 'Import chat'}
        />
      </label>
    </>
  );
}
import React from 'react';
import { IconButton } from '~/components/ui/IconButton';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface ExportChatButtonProps {
  exportChat?: () => void;
}

export function ExportChatButton({ exportChat }: ExportChatButtonProps) {
  const { language } = useLanguage();

  return (
    <IconButton
      icon="i-ph:download"
      onClick={exportChat}
      className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      title={language === 'es' ? 'Exportar chat' : 'Export chat'}
    />
  );
}
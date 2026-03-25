import React from 'react';
import { IconButton } from '~/components/ui/IconButton';

interface SendButtonProps {
  show: boolean;
  isStreaming: boolean;
  onClick: (event: React.UIEvent) => void;
}

export function SendButton({ show, isStreaming, onClick }: SendButtonProps) {
  if (!show) return null;

  return (
    <IconButton
      icon={isStreaming ? "i-ph:stop" : "i-ph:paper-plane-tilt"}
      onClick={onClick}
      className={`${
        isStreaming 
          ? 'bg-red-600 hover:bg-red-700 text-white' 
          : 'bg-purple-600 hover:bg-purple-700 text-white'
      }`}
    />
  );
}
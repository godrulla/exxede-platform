import React from 'react';
import { IconButton } from '~/components/ui/IconButton';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface SpeechRecognitionButtonProps {
  isListening: boolean;
  onSpeechResult: (result: string) => void;
}

export function SpeechRecognitionButton({ isListening, onSpeechResult }: SpeechRecognitionButtonProps) {
  const { language } = useLanguage();

  const startListening = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.lang = language === 'es' ? 'es-ES' : 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const result = event.results[0][0].transcript;
        onSpeechResult(result);
      };

      recognition.start();
    } else {
      alert(language === 'es' 
        ? 'Tu navegador no soporta reconocimiento de voz'
        : 'Your browser does not support speech recognition'
      );
    }
  };

  return (
    <IconButton
      icon="i-ph:microphone"
      onClick={startListening}
      className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
      title={language === 'es' ? 'Dictado por voz' : 'Voice dictation'}
    />
  );
}
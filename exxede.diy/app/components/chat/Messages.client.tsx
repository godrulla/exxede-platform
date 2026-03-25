import type { Message } from 'ai';
import React from 'react';
import { useLanguage } from '~/lib/hooks/useLanguage';

interface MessagesProps {
  messages: Message[];
  isStreaming: boolean;
  className?: string;
}

export function Messages({ messages, isStreaming, className = '' }: MessagesProps) {
  const { language } = useLanguage();

  return (
    <div className={`space-y-4 ${className}`}>
      {messages.map((message) => (
        <div
          key={message.id}
          className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-3xl px-4 py-3 rounded-lg ${
              message.role === 'user'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium">
                {message.role === 'user' 
                  ? (language === 'es' ? 'Tú' : 'You')
                  : 'Exxede'
                }
              </span>
            </div>
            <div className="prose prose-sm max-w-none">
              {message.content.split('\n').map((line, index) => (
                <p key={index} className="mb-2 last:mb-0">
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      ))}
      
      {isStreaming && (
        <div className="flex justify-start">
          <div className="max-w-3xl px-4 py-3 rounded-lg bg-gray-100 dark:bg-gray-800">
            <div className="flex items-center gap-2">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              </div>
              <span className="text-sm text-gray-500">
                {language === 'es' ? 'Exxede está escribiendo...' : 'Exxede is typing...'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
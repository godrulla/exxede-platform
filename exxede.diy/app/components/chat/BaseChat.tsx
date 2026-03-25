import type { Message } from 'ai';
import React, { type RefCallback, useEffect, useState, useRef, useCallback } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { Menu } from '~/components/sidebar/Menu.client';
import { IconButton } from '~/components/ui/IconButton';
import { Workbench } from '~/components/workbench/Workbench.client';
import { classNames } from '~/utils/classNames';
import { MODEL_LIST, PROVIDER_LIST, initializeModelList, DEFAULT_MODEL, DEFAULT_PROVIDER } from '~/utils/constants';
import { Messages } from '~/components/chat/Messages.client';
import { SendButton } from '~/components/chat/SendButton.client';
import { APIKeyManager } from '~/components/chat/APIKeyManager';
import { useLanguage } from '~/lib/hooks/useLanguage';
import Cookies from 'js-cookie';
import { ExportChatButton } from '~/components/chat/chatExportAndImport/ExportChatButton';
import { ImportButtons } from '~/components/chat/chatExportAndImport/ImportButtons';
import { ExamplePrompts } from '~/components/chat/ExamplePrompts';
import { GitCloneButton } from '~/components/chat/GitCloneButton';
import { FilePreview } from '~/components/chat/FilePreview';
import { ModelSelector } from '~/components/chat/ModelSelector';
import { SpeechRecognitionButton } from '~/components/chat/SpeechRecognition';
import { workbenchStore } from '~/lib/stores/workbench';
import { useStore } from '@nanostores/react';
import { useMessageParser } from '~/lib/hooks/useMessageParser';
import type { IProviderSetting, ProviderInfo } from '~/types/model';

import styles from './BaseChat.module.scss';

const TEXTAREA_MIN_HEIGHT = 76;

export function BaseChat() {
  const { language, t } = useLanguage();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // State management
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [provider, setProvider] = useState<ProviderInfo>(DEFAULT_PROVIDER);
  const [providers, setProviders] = useState<ProviderInfo[]>(PROVIDER_LIST);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [imageDataList, setImageDataList] = useState<string[]>([]);

  // API Keys management
  const [apiKeys, setApiKeys] = useState<Record<string, string>>(() => {
    if (typeof window !== 'undefined') {
      const savedKeys = Cookies.get('apiKeys');
      if (savedKeys) {
        try {
          return JSON.parse(savedKeys);
        } catch (error) {
          console.error('Failed to parse API keys from cookies:', error);
          return {};
        }
      }
    }
    return {};
  });

  // Workbench state
  const showWorkbench = useStore(workbenchStore.showWorkbench);
  const chatStarted = messages.length > 0;
  const TEXTAREA_MAX_HEIGHT = chatStarted ? 400 : 200;

  // Message parser for handling AI responses
  const { parseMessages } = useMessageParser();

  // Initialize providers
  useEffect(() => {
    initializeModelList().then(() => {
      setProviders([...PROVIDER_LIST]);
    });
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = `${TEXTAREA_MIN_HEIGHT}px`;
      const scrollHeight = textareaRef.current.scrollHeight;
      const newHeight = Math.min(scrollHeight, TEXTAREA_MAX_HEIGHT);
      textareaRef.current.style.height = `${newHeight}px`;
    }
  }, [input, TEXTAREA_MAX_HEIGHT]);

  // Parse AI messages for file creation and commands
  useEffect(() => {
    parseMessages(messages, isStreaming);
  }, [messages, isStreaming, parseMessages]);

  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(event.target.value);
  }, []);

  const sendMessage = useCallback(async (event: React.UIEvent, messageInput?: string) => {
    const messageToSend = messageInput || input.trim();
    if (!messageToSend || isStreaming) return;

    const apiKey = apiKeys[provider.name];
    if (!apiKey) {
      alert(language === 'es' 
        ? `Por favor, configura tu API key para ${provider.name}` 
        : `Please configure your API key for ${provider.name}`);
      return;
    }

    setInput('');
    setIsStreaming(true);
    
    // Show workbench when chat starts
    if (!chatStarted) {
      workbenchStore.setShowWorkbench(true);
    }

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageToSend,
    };

    setMessages(prev => [...prev, userMessage]);

    // Create assistant message
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'assistant',
      content: '',
    };

    setMessages(prev => [...prev, assistantMessage]);

    try {
      // Create abort controller for this request
      abortControllerRef.current = new AbortController();

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          config: {
            provider: provider.name,
            model,
            apiKey,
          },
          stream: true,
          useIntelligentRouting: true,
        }),
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                
                if (data.type === 'text') {
                  assistantContent += data.content;
                  setMessages(prev => 
                    prev.map(msg => 
                      msg.id === assistantMessage.id 
                        ? { ...msg, content: assistantContent }
                        : msg
                    )
                  );
                } else if (data.type === 'complete') {
                  console.log('Stream completed:', data);
                } else if (data.type === 'error') {
                  throw new Error(data.error);
                }
              } catch (parseError) {
                console.error('Failed to parse chunk:', parseError);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      console.error('Chat error:', error);
      
      // Update the assistant message with error
      const errorMessage = error instanceof Error 
        ? error.message 
        : (language === 'es' ? 'Error desconocido' : 'Unknown error');

      setMessages(prev => 
        prev.map(msg => 
          msg.id === assistantMessage.id 
            ? { 
                ...msg, 
                content: language === 'es' 
                  ? `Lo siento, ocurrió un error: ${errorMessage}` 
                  : `Sorry, an error occurred: ${errorMessage}` 
              }
            : msg
        )
      );
    } finally {
      setIsStreaming(false);
      abortControllerRef.current = null;
    }
  }, [input, messages, provider, model, apiKeys, isStreaming, chatStarted, language]);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const exportChat = useCallback(() => {
    const chatData = {
      messages,
      timestamp: new Date().toISOString(),
      model,
      provider: provider.name,
    };
    
    const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exxede-chat-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [messages, model, provider]);

  const importChat = useCallback(async (description: string, importedMessages: Message[]) => {
    setMessages(importedMessages);
    if (importedMessages.length > 0) {
      workbenchStore.setShowWorkbench(true);
    }
  }, []);

  return (
    <div
      className={classNames(
        styles.BaseChat,
        'relative flex h-full w-full overflow-hidden bg-white dark:bg-gray-900',
      )}
      data-chat-visible={!showWorkbench}
    >
      <ClientOnly>
        {() => (
          <>
            {/* Sidebar Menu */}
            <Menu 
              isMenuOpen={isMenuOpen}
              setIsMenuOpen={setIsMenuOpen}
            />

            {/* Main Content Area */}
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Header */}
              <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                <div className="flex items-center gap-3">
                  <IconButton
                    icon="i-ph:sidebar"
                    onClick={() => setIsMenuOpen(!isMenuOpen)}
                    className="md:hidden"
                  />
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                      <span className="text-white font-bold text-sm">E</span>
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                      Exxede.diy
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <ModelSelector
                    model={model}
                    setModel={setModel}
                    provider={provider}
                    setProvider={setProvider}
                    providerList={providers}
                    apiKeys={apiKeys}
                  />
                  <APIKeyManager
                    provider={provider}
                    apiKey={apiKeys[provider.name] || ''}
                    setApiKey={(key) => {
                      const updatedApiKeys = { ...apiKeys, [provider.name]: key };
                      setApiKeys(updatedApiKeys);
                      Cookies.set('apiKeys', JSON.stringify(updatedApiKeys));
                    }}
                  />
                </div>
              </header>

              {/* Chat Content */}
              <div className="flex flex-1 overflow-hidden">
                {/* Chat Messages Area */}
                <div className="flex flex-col flex-1 overflow-hidden">
                  {!chatStarted && (
                    <div className="flex-1 flex flex-col items-center justify-center p-8">
                      <div className="text-center max-w-2xl">
                        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                          {language === 'es' ? '¡Bienvenido a Exxede.diy!' : 'Welcome to Exxede.diy!'}
                        </h2>
                        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
                          {language === 'es' 
                            ? 'Plataforma de desarrollo web con IA diseñada para desarrolladores hispanos'
                            : 'AI-powered web development platform designed for Hispanic developers'
                          }
                        </p>
                        <ExamplePrompts 
                          setInput={(prompt) => setInput(prompt)}
                        />
                      </div>
                    </div>
                  )}

                  {chatStarted && (
                    <div className="flex-1 overflow-y-auto px-4 py-6">
                      <Messages
                        messages={messages}
                        isStreaming={isStreaming}
                      />
                      <div ref={messagesEndRef} />
                    </div>
                  )}

                  {/* Chat Input */}
                  <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4">
                    <div className="flex items-end gap-3 max-w-4xl mx-auto">
                      {/* File Upload & Actions */}
                      <div className="flex items-center gap-2">
                        <ImportButtons importChat={importChat} />
                        <ExportChatButton exportChat={exportChat} />
                        <GitCloneButton />
                      </div>

                      {/* Message Input */}
                      <div className="flex-1 relative">
                        <textarea
                          ref={textareaRef}
                          className={classNames(
                            'w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent',
                            'placeholder:text-gray-500 dark:placeholder:text-gray-400',
                            'text-gray-900 dark:text-white'
                          )}
                          style={{
                            minHeight: TEXTAREA_MIN_HEIGHT,
                            maxHeight: TEXTAREA_MAX_HEIGHT,
                          }}
                          placeholder={
                            language === 'es' 
                              ? 'Describe tu proyecto o haz una pregunta...'
                              : 'Describe your project or ask a question...'
                          }
                          value={input}
                          onChange={handleInputChange}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                              event.preventDefault();
                              sendMessage(event);
                            }
                          }}
                        />

                        {/* File Preview */}
                        {uploadedFiles.length > 0 && (
                          <FilePreview 
                            files={uploadedFiles}
                            imageDataList={imageDataList}
                            setUploadedFiles={setUploadedFiles}
                            setImageDataList={setImageDataList}
                          />
                        )}
                      </div>

                      {/* Send Controls */}
                      <div className="flex items-center gap-2">
                        <SpeechRecognitionButton
                          isListening={false}
                          onSpeechResult={(result) => setInput(result)}
                        />
                        
                        <SendButton
                          show={input.length > 0 || isStreaming}
                          isStreaming={isStreaming}
                          onClick={(event) => {
                            if (isStreaming) {
                              handleStop();
                            } else {
                              sendMessage(event);
                            }
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Workbench */}
            <Workbench 
              chatStarted={chatStarted}
              isStreaming={isStreaming}
            />
          </>
        )}
      </ClientOnly>
    </div>
  );
}
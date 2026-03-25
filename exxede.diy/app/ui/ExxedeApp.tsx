/*
 * Exxede.diy - Spanish-First AI Development Platform
 * Based on bolt.diy architecture with Spanish localization and cultural optimization
 */
import type { Message } from 'ai';
import React, { type RefCallback, useEffect, useState } from 'react';
import { ClientOnly } from 'remix-utils/client-only';
import { Menu } from '~/components/sidebar/Menu.client';
import { IconButton } from '~/components/ui/IconButton';
import { Workbench } from '~/components/workbench/Workbench.client';
import { classNames } from '~/utils/classNames';
import { MODEL_LIST, PROVIDER_LIST, initializeModelList } from '~/utils/constants';
import { Messages } from '~/components/chat/Messages.client';
import { SendButton } from '~/components/chat/SendButton.client';
import { APIKeyManager } from '~/components/chat/APIKeyManager';
import { useLanguage } from '~/lib/hooks/useLanguage';
import Cookies from 'js-cookie';
import * as Tooltip from '@radix-ui/react-tooltip';

import styles from '~/components/chat/BaseChat.module.scss';
import { ExportChatButton } from '~/components/chat/chatExportAndImport/ExportChatButton';
import { ImportButtons } from '~/components/chat/chatExportAndImport/ImportButtons';
import { ExamplePrompts } from '~/components/chat/ExamplePrompts';
import GitCloneButton from '~/components/chat/GitCloneButton';

import FilePreview from '~/components/chat/FilePreview';
import { ModelSelector } from '~/components/chat/ModelSelector';
import { SpeechRecognitionButton } from '~/components/chat/SpeechRecognition';
import type { IProviderSetting, ProviderInfo } from '~/types/model';

const TEXTAREA_MIN_HEIGHT = 76;

interface ExxedeAppProps {
  textareaRef?: React.RefObject<HTMLTextAreaElement> | undefined;
  messageRef?: RefCallback<HTMLDivElement> | undefined;
  scrollRef?: RefCallback<HTMLDivElement> | undefined;
  showChat?: boolean;
  chatStarted?: boolean;
  isStreaming?: boolean;
  messages?: Message[];
  description?: string;
  enhancingPrompt?: boolean;
  promptEnhanced?: boolean;
  input?: string;
  model?: string;
  setModel?: (model: string) => void;
  provider?: ProviderInfo;
  setProvider?: (provider: ProviderInfo) => void;
  providerList?: ProviderInfo[];
  handleStop?: () => void;
  sendMessage?: (event: React.UIEvent, messageInput?: string) => void;
  handleInputChange?: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  enhancePrompt?: () => void;
  importChat?: (description: string, messages: Message[]) => Promise<void>;
  exportChat?: () => void;
  uploadedFiles?: File[];
  setUploadedFiles?: (files: File[]) => void;
  imageDataList?: string[];
  setImageDataList?: (dataList: string[]) => void;
}

export const ExxedeApp = React.forwardRef<HTMLDivElement, ExxedeAppProps>(
  (
    {
      textareaRef,
      messageRef,
      scrollRef,
      showChat = true,
      chatStarted = false,
      isStreaming = false,
      model,
      setModel,
      provider,
      setProvider,
      providerList,
      input = '',
      enhancingPrompt,
      handleInputChange,
      promptEnhanced,
      enhancePrompt,
      sendMessage,
      handleStop,
      importChat,
      exportChat,
      uploadedFiles = [],
      setUploadedFiles,
      imageDataList = [],
      setImageDataList,
      messages,
    },
    ref,
  ) => {
    const { language, t } = useLanguage();
    const TEXTAREA_MAX_HEIGHT = chatStarted ? 400 : 200;
    const [apiKeys, setApiKeys] = useState<Record<string, string>>(() => {
      const savedKeys = Cookies.get('apiKeys');

      if (savedKeys) {
        try {
          return JSON.parse(savedKeys);
        } catch (error) {
          console.error('Failed to parse API keys from cookies:', error);
          return {};
        }
      }

      return {};
    });

    const [providers, setProviders] = useState<ProviderInfo[]>(PROVIDER_LIST);

    useEffect(() => {
      initializeModelList().then(() => {
        setProviders([...PROVIDER_LIST]);
      });
    }, []);

    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
      <div
        ref={ref}
        className={classNames(
          styles.BaseChat,
          'relative flex h-full w-full overflow-hidden bg-white dark:bg-gray-900',
        )}
        data-chat-visible={showChat}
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
                    {provider && (
                      <ModelSelector
                        model={model}
                        setModel={setModel}
                        provider={provider}
                        setProvider={setProvider}
                        providerList={providers}
                        apiKeys={apiKeys}
                      />
                    )}
                    <APIKeyManager
                      provider={provider}
                      apiKey={provider ? apiKeys[provider.name] || '' : ''}
                      setApiKey={(key) => {
                        if (provider) {
                          const updatedApiKeys = { ...apiKeys, [provider.name]: key };
                          setApiKeys(updatedApiKeys);
                          Cookies.set('apiKeys', JSON.stringify(updatedApiKeys));
                        }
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
                            setInput={(prompt) => {
                              if (textareaRef?.current) {
                                textareaRef.current.value = prompt;
                                handleInputChange?.({ 
                                  target: { value: prompt } 
                                } as React.ChangeEvent<HTMLTextAreaElement>);
                              }
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {chatStarted && messages && (
                      <Messages
                        ref={messageRef}
                        className="flex-1 overflow-y-auto px-4 py-6"
                        messages={messages}
                        isStreaming={isStreaming}
                      />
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
                                sendMessage?.(event);
                              }
                            }}
                          />

                          {/* File Preview */}
                          {uploadedFiles && uploadedFiles.length > 0 && (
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
                            onSpeechResult={(result) => {
                              if (textareaRef?.current) {
                                textareaRef.current.value = result;
                                handleInputChange?.({ 
                                  target: { value: result } 
                                } as React.ChangeEvent<HTMLTextAreaElement>);
                              }
                            }}
                          />
                          
                          <SendButton
                            show={input.length > 0 || isStreaming}
                            isStreaming={isStreaming}
                            onClick={(event) => {
                              if (isStreaming) {
                                handleStop?.();
                              } else {
                                sendMessage?.(event);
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
  },
);

ExxedeApp.displayName = 'ExxedeApp';
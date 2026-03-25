import type { Message } from 'ai';
import { useCallback, useState } from 'react';
import { MessageParser } from '~/lib/runtime/message-parser';
import { workbenchStore } from '~/lib/stores/workbench';
const extractTextContent = (message: Message) =>
  Array.isArray(message.content)
    ? (message.content.find((item) => item.type === 'text')?.text as string) || ''
    : message.content;

export function useMessageParser() {
  const [parsedMessages, setParsedMessages] = useState<{ [key: number]: string }>({});

  const parseMessages = useCallback((messages: Message[], isLoading: boolean) => {
    if (isLoading) return; // Don't parse while streaming

    // Process the last assistant message
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || lastMessage.role !== 'assistant') return;

    try {
      const content = extractTextContent(lastMessage);
      const { artifacts, actions } = MessageParser.parseMessage(content, lastMessage.id);

      // Handle artifacts
      artifacts.forEach(artifact => {
        console.log('Processing artifact:', artifact);
        workbenchStore.addArtifact(artifact);
        workbenchStore.setShowWorkbench(true);
      });

      // Handle actions
      actions.forEach(action => {
        console.log('Processing action:', action);
        workbenchStore.addAction(action);
        workbenchStore.runAction(action, false);
      });

      // Update parsed messages state
      setParsedMessages(prev => ({
        ...prev,
        [messages.length - 1]: content
      }));

    } catch (error) {
      console.error('Failed to parse AI message:', error);
    }
  }, []);

  return { parsedMessages, parseMessages };
}

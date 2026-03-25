import type { Message } from 'ai';
import { useCallback, useState } from 'react';
import { ExxedeMessageParser } from '~/lib/exxede/message-parser';
import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('useExxedeMessageParser');

export interface UseExxedeMessageParserOptions {
  onArtifactOpen?: (data: any) => void;
  onArtifactClose?: (data: any) => void;
  onActionOpen?: (data: any) => void;
  onActionClose?: (data: any) => void;
  onActionStream?: (data: any) => void;
}

export function useExxedeMessageParser(options: UseExxedeMessageParserOptions = {}) {
  const [parsedMessages, setParsedMessages] = useState<{ [key: number]: string }>({});

  const messageParser = new ExxedeMessageParser({
    callbacks: {
      onArtifactOpen: (data) => {
        logger.trace('onArtifactOpen', data);
        options.onArtifactOpen?.(data);
      },
      onArtifactClose: (data) => {
        logger.trace('onArtifactClose', data);
        options.onArtifactClose?.(data);
      },
      onActionOpen: (data) => {
        logger.trace('onActionOpen', data.action);
        options.onActionOpen?.(data);
      },
      onActionClose: (data) => {
        logger.trace('onActionClose', data.action);
        options.onActionClose?.(data);
      },
      onActionStream: (data) => {
        logger.trace('onActionStream', data.action);
        options.onActionStream?.(data);
      },
    },
  });

  const parseMessages = useCallback((messages: Message[], isLoading: boolean) => {
    if (!messages || messages.length === 0) {
      return;
    }

    let reset = false;

    if (import.meta.env.DEV && !isLoading) {
      reset = true;
      messageParser.reset();
    }

    for (const [index, message] of messages.entries()) {
      if (message.role === 'assistant' && message.content) {
        const newParsedContent = messageParser.parse(message.id, message.content);

        setParsedMessages((prevParsed) => {
          const existing = prevParsed[index] || '';
          const shouldUpdate = !reset ? existing + newParsedContent : newParsedContent;

          // Only update if content actually changed to prevent infinite loops
          if (existing !== shouldUpdate) {
            return {
              ...prevParsed,
              [index]: shouldUpdate,
            };
          }

          return prevParsed;
        });
      }
    }
  }, []);

  const reset = useCallback(() => {
    messageParser.reset();
    setParsedMessages({});
  }, [messageParser]);

  return {
    parsedMessages,
    parseMessages,
    reset,
  };
}

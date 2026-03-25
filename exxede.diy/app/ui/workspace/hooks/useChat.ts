import { useState, useEffect, useRef, useCallback } from 'react';
import { webContainerManager } from '~/lib/web-container/manager';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  streaming?: boolean;
  provider?: string;
}

let messageIdCounter = 0;
const generateMessageId = () => `${Date.now()}-${++messageIdCounter}`;

// Session persistence utilities
const STORAGE_KEY = 'exxede_chat_history';
const MAX_STORED_SESSIONS = 5;

interface ChatSession {
  id: string;
  projectName: string;
  messages: ChatMessage[];
  timestamp: Date;
  lastActivity: Date;
}

const loadChatHistory = (): ChatSession[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return [];
    }

    const sessions: ChatSession[] = JSON.parse(stored);

    // Convert string dates back to Date objects
    return sessions.map((session) => ({
      ...session,
      timestamp: new Date(session.timestamp),
      lastActivity: new Date(session.lastActivity),
      messages: session.messages.map((msg) => ({
        ...msg,
        timestamp: new Date(msg.timestamp),
      })),
    }));
  } catch (error) {
    console.error('Failed to load chat history:', error);
    return [];
  }
};

const saveChatHistory = (sessions: ChatSession[]) => {
  try {
    // Keep only the most recent sessions
    const recentSessions = sessions
      .sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
      .slice(0, MAX_STORED_SESSIONS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(recentSessions));
  } catch (error) {
    console.error('Failed to save chat history:', error);
  }
};

const getCurrentSessionId = (initialPrompt: string) => {
  // Create a consistent session ID based on the initial prompt
  return `session-${btoa(initialPrompt)
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 16)}`;
};

export function useChat(containerName: string, containerReady: boolean, initialPrompt: string, language: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId] = useState(() => getCurrentSessionId(initialPrompt));
  const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const onFileCreateRef = useRef<((filePath: string, content: string) => void) | null>(null);
  const onCommandExecuteRef = useRef<((command: string, args: string[]) => void) | null>(null);
  const processedCommandsRef = useRef<Set<string>>(new Set());
  const hasInitializedRef = useRef(false);

  // Load chat history on component mount
  useEffect(() => {
    const history = loadChatHistory();
    setChatHistory(history);

    // Try to restore existing session
    const existingSession = history.find((session) => session.id === sessionId);

    if (existingSession && existingSession.messages.length > 0) {
      setMessages(existingSession.messages);
      hasInitializedRef.current = true;
    }
  }, [sessionId]);

  useEffect(() => {
    if (containerReady && !hasInitializedRef.current) {
      const initialMessage: ChatMessage = {
        id: '1',
        role: 'assistant',
        content:
          language === 'es'
            ? `Iniciando la creación de "${initialPrompt}". Te mantendré informado del progreso.`
            : `Initiating creation of "${initialPrompt}". I'll keep you updated on the progress.`,
        timestamp: new Date(),
      };
      setMessages([initialMessage]);
      hasInitializedRef.current = true;

      // Auto-send the initial prompt to start the AI development process
      setTimeout(() => {
        sendMessage(initialPrompt, true);
      }, 1000);
    }
  }, [language, initialPrompt, containerReady]);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (messages.length > 0 && hasInitializedRef.current) {
      const updatedHistory = [...chatHistory];
      const sessionIndex = updatedHistory.findIndex((session) => session.id === sessionId);

      const currentSession: ChatSession = {
        id: sessionId,
        projectName: initialPrompt,
        messages,
        timestamp: sessionIndex >= 0 ? updatedHistory[sessionIndex].timestamp : new Date(),
        lastActivity: new Date(),
      };

      if (sessionIndex >= 0) {
        updatedHistory[sessionIndex] = currentSession;
      } else {
        updatedHistory.push(currentSession);
      }

      setChatHistory(updatedHistory);
      saveChatHistory(updatedHistory);
    }
  }, [messages, sessionId, initialPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (messageContent?: string, isInitial: boolean = false) => {
    const currentMessage = messageContent || input;

    if (!currentMessage.trim() || isLoading) {
      return;
    }

    if (!containerReady) {
      setMessages((prev) => [
        ...prev,
        {
          id: generateMessageId(),
          role: 'system',
          content: 'WebContainer is not ready yet. Please wait a moment.',
          timestamp: new Date(),
        },
      ]);
      return;
    }

    const userMessage: ChatMessage = {
      id: generateMessageId(),
      role: 'user',
      content: currentMessage,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);

    if (!isInitial) {
      setInput('');
    }

    // Reset processed commands for new message
    processedCommandsRef.current.clear();

    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-WebContainer-Name': containerName!,
        },
        body: JSON.stringify({
          messages: [...messages, userMessage].map((m) => ({ role: m.role, content: m.content })),
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body?.getReader();

      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();
      let fullContent = '';

      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        streaming: true,
      };

      const aiMessageId = aiMessage.id;

      setMessages((prev) => [...prev, aiMessage]);

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === 'command') {
                  // Create unique command ID for frontend deduplication
                  const commandId = `${data.command}-${JSON.stringify(data.payload)}`;

                  // Skip if we've already processed this command
                  if (processedCommandsRef.current.has(commandId)) {
                    return; // Silently skip duplicates
                  }

                  // Mark command as processed
                  processedCommandsRef.current.add(commandId);

                  // Handle WebContainer commands
                  if (data.command === 'create_file') {
                    try {
                      await webContainerManager.writeFile(data.payload.filePath, data.payload.fileContent);

                      if (onFileCreateRef.current) {
                        onFileCreateRef.current(data.payload.filePath, data.payload.fileContent);
                      }

                      console.log(`File created: ${data.payload.filePath}`);
                    } catch (error) {
                      console.error(`Failed to create file ${data.payload.filePath}:`, error);
                    }
                  } else if (data.command === 'execute_command') {
                    try {
                      const fullCommand = `${data.payload.command} ${(data.payload.args || []).join(' ')}`;

                      // Add execution status to chat
                      const executionMsg =
                        language === 'es'
                          ? `🔧 Ejecutando: \`${fullCommand}\`\n\n*Ver salida en terminal abajo*`
                          : `🔧 Executing: \`${fullCommand}\`\n\n*See output in terminal below*`;

                      fullContent += executionMsg;
                      setMessages((prev) =>
                        prev.map((msg) => (msg.id === aiMessageId ? { ...msg, content: fullContent } : msg)),
                      );

                      /*
                       * Notify the workspace to execute the command
                       * The workspace will handle the actual execution and terminal output
                       */
                      if (onCommandExecuteRef.current) {
                        onCommandExecuteRef.current(data.payload.command, data.payload.args || []);
                      }

                      // Command sent to workspace successfully
                    } catch (error) {
                      console.error(`Failed to send command to workspace:`, error);
                    }
                  }
                } else if (data.type === 'text') {
                  // Filter out XML action blocks and JSON command blocks from chat display
                  let filteredContent = data.content;

                  // Remove Exxede XML action blocks that are being executed
                  const exxedeActionRegex = /<exxedeAction[\s\S]*?<\/exxedeAction>/g;
                  filteredContent = filteredContent.replace(exxedeActionRegex, '');

                  // Remove Exxede XML artifact blocks
                  const exxedeArtifactRegex = /<exxedeArtifact[\s\S]*?<\/exxedeArtifact>/g;
                  filteredContent = filteredContent.replace(exxedeArtifactRegex, '');

                  // Remove JSON command blocks that are being executed in terminal
                  const jsonBlockRegex = /```json\s*\n\{[\s\S]*?\}\s*\n```/g;
                  filteredContent = filteredContent.replace(jsonBlockRegex, '');

                  // Only add non-empty content to chat
                  if (filteredContent.trim()) {
                    fullContent += filteredContent;
                    setMessages((prev) =>
                      prev.map((msg) => (msg.id === aiMessageId ? { ...msg, content: fullContent } : msg)),
                    );
                  }
                } else if (data.type === 'complete') {
                  setMessages((prev) =>
                    prev.map((msg) => (msg.id === aiMessageId ? { ...msg, streaming: false } : msg)),
                  );
                } else if (data.type === 'error') {
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === aiMessageId ? { ...msg, content: `Error: ${data.error}`, streaming: false } : msg,
                    ),
                  );
                }
              } catch (e) {
                // If it's not valid JSON, treat as plain text but filter XML blocks
                let filteredLine = line;

                // Remove Exxede XML blocks from plain text fallback
                const exxedeActionRegex = /<exxedeAction[\s\S]*?<\/exxedeAction>/g;
                filteredLine = filteredLine.replace(exxedeActionRegex, '');

                const exxedeArtifactRegex = /<exxedeArtifact[\s\S]*?<\/exxedeArtifact>/g;
                filteredLine = filteredLine.replace(exxedeArtifactRegex, '');

                // Only add non-empty content
                if (filteredLine.trim()) {
                  fullContent += filteredLine;
                  setMessages((prev) =>
                    prev.map((msg) => (msg.id === aiMessageId ? { ...msg, content: fullContent } : msg)),
                  );
                }
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
        // Clear streaming state for the AI message
        setMessages((prev) => prev.map((msg) => (msg.id === aiMessageId ? { ...msg, streaming: false } : msg)));
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          language === 'es' ? 'Hubo un error. Por favor intenta de nuevo.' : 'There was an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
      
      // Clear streaming state for any streaming messages
      setMessages((prev) => prev.map((msg) => (msg.streaming ? { ...msg, streaming: false } : msg)));
    }

    setIsLoading(false);
  };

  const setOnFileCreate = useCallback((callback: (filePath: string, content: string) => void) => {
    onFileCreateRef.current = callback;
  }, []);

  const setOnCommandExecute = useCallback((callback: (command: string, args: string[]) => void) => {
    onCommandExecuteRef.current = callback;
  }, []);

  const clearChatHistory = useCallback(() => {
    const updatedHistory = chatHistory.filter((session) => session.id !== sessionId);
    setChatHistory(updatedHistory);
    saveChatHistory(updatedHistory);

    // Reset current session
    setMessages([]);
    hasInitializedRef.current = false;
  }, [chatHistory, sessionId]);

  const loadPreviousSession = useCallback((sessionToLoad: ChatSession) => {
    setMessages(sessionToLoad.messages);
    hasInitializedRef.current = true;
  }, []);

  return {
    messages,
    input,
    setInput,
    isLoading,
    sendMessage,
    messagesEndRef,
    setOnFileCreate,
    setOnCommandExecute,
    chatHistory,
    clearChatHistory,
    loadPreviousSession,
    currentSessionId: sessionId,
  };
}

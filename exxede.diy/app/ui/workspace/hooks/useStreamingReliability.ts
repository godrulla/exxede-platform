import { useRef, useCallback } from 'react';

interface StreamingOptions {
  maxRetries?: number;
  retryDelay?: number;
  heartbeatTimeout?: number;
  chunkTimeout?: number;
  maxChunkSize?: number;
}

interface StreamingState {
  isStreaming: boolean;
  retryCount: number;
  lastHeartbeat: number;
  chunkBuffer: Map<number, string>;
  lastChunkId: number;
  receivedChunks: number;
}

export function useStreamingReliability(options: StreamingOptions = {}) {
  const {
    maxRetries = 3,
    retryDelay = 1000,
    heartbeatTimeout = 35000,
    chunkTimeout = 10000,
    maxChunkSize = 1024,
  } = options;

  const streamingStateRef = useRef<StreamingState>({
    isStreaming: false,
    retryCount: 0,
    lastHeartbeat: Date.now(),
    chunkBuffer: new Map(),
    lastChunkId: -1,
    receivedChunks: 0,
  });

  const heartbeatTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chunkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Start streaming session
  const startStream = useCallback(() => {
    streamingStateRef.current = {
      isStreaming: true,
      retryCount: 0,
      lastHeartbeat: Date.now(),
      chunkBuffer: new Map(),
      lastChunkId: -1,
      receivedChunks: 0,
    };

    // Set up heartbeat monitoring
    heartbeatTimeoutRef.current = setTimeout(() => {
      if (streamingStateRef.current.isStreaming) {
        console.warn('Stream heartbeat timeout');

        // Trigger retry mechanism
      }
    }, heartbeatTimeout);
  }, [heartbeatTimeout]);

  // Process incoming chunk
  const processChunk = useCallback(
    (data: any) => {
      const state = streamingStateRef.current;

      if (data.type === 'heartbeat') {
        state.lastHeartbeat = Date.now();

        // Reset heartbeat timeout
        if (heartbeatTimeoutRef.current) {
          clearTimeout(heartbeatTimeoutRef.current);
        }

        heartbeatTimeoutRef.current = setTimeout(() => {
          if (state.isStreaming) {
            console.warn('Stream heartbeat timeout');
          }
        }, heartbeatTimeout);

        return null;
      }

      if (data.type === 'text') {
        state.lastHeartbeat = Date.now();
        state.receivedChunks++;

        // Handle chunk ordering
        if (data.chunkId !== undefined) {
          state.chunkBuffer.set(data.chunkId, data.content);

          // Process chunks in order
          const orderedChunks: string[] = [];
          let nextChunkId = state.lastChunkId + 1;

          while (state.chunkBuffer.has(nextChunkId)) {
            const chunk = state.chunkBuffer.get(nextChunkId)!;
            orderedChunks.push(chunk);
            state.chunkBuffer.delete(nextChunkId);
            state.lastChunkId = nextChunkId;
            nextChunkId++;
          }

          return orderedChunks.join('');
        }

        return data.content;
      }

      if (data.type === 'complete') {
        state.isStreaming = false;
        cleanup();
        console.log(`Stream completed: ${state.receivedChunks} chunks received`);
      }

      if (data.type === 'error') {
        state.isStreaming = false;
        cleanup();
        console.error('Stream error:', data.error);
      }

      return null;
    },
    [heartbeatTimeout],
  );

  // Cleanup function
  const cleanup = useCallback(() => {
    if (heartbeatTimeoutRef.current) {
      clearTimeout(heartbeatTimeoutRef.current);
      heartbeatTimeoutRef.current = null;
    }

    if (chunkTimeoutRef.current) {
      clearTimeout(chunkTimeoutRef.current);
      chunkTimeoutRef.current = null;
    }
  }, []);

  // Retry mechanism
  const shouldRetry = useCallback(
    (error: Error): boolean => {
      const state = streamingStateRef.current;

      if (state.retryCount >= maxRetries) {
        return false;
      }

      // Retry on network errors, timeouts, and specific HTTP errors
      if (
        error.message.includes('timeout') ||
        error.message.includes('network') ||
        error.message.includes('500') ||
        error.message.includes('502') ||
        error.message.includes('503')
      ) {
        return true;
      }

      return false;
    },
    [maxRetries],
  );

  // Calculate retry delay with exponential backoff
  const getRetryDelay = useCallback((): number => {
    const state = streamingStateRef.current;
    return retryDelay * Math.pow(2, state.retryCount);
  }, [retryDelay]);

  // Enhanced error handling
  const handleError = useCallback(
    (error: Error) => {
      const state = streamingStateRef.current;

      console.error('Streaming error:', error);

      cleanup();

      if (shouldRetry(error)) {
        state.retryCount++;
        console.log(`Retrying stream (${state.retryCount}/${maxRetries}) in ${getRetryDelay()}ms`);

        return {
          shouldRetry: true,
          delay: getRetryDelay(),
          retryCount: state.retryCount,
        };
      }

      state.isStreaming = false;

      return {
        shouldRetry: false,
        delay: 0,
        retryCount: state.retryCount,
      };
    },
    [shouldRetry, getRetryDelay, maxRetries, cleanup],
  );

  // Get current streaming stats
  const getStreamingStats = useCallback(() => {
    const state = streamingStateRef.current;
    return {
      isStreaming: state.isStreaming,
      retryCount: state.retryCount,
      receivedChunks: state.receivedChunks,
      bufferedChunks: state.chunkBuffer.size,
      lastHeartbeat: state.lastHeartbeat,
      timeSinceLastHeartbeat: Date.now() - state.lastHeartbeat,
    };
  }, []);

  // Connection health check
  const isConnectionHealthy = useCallback((): boolean => {
    const state = streamingStateRef.current;
    const timeSinceHeartbeat = Date.now() - state.lastHeartbeat;

    return state.isStreaming && timeSinceHeartbeat < heartbeatTimeout;
  }, [heartbeatTimeout]);

  // Reset streaming state
  const resetStream = useCallback(() => {
    cleanup();
    streamingStateRef.current = {
      isStreaming: false,
      retryCount: 0,
      lastHeartbeat: Date.now(),
      chunkBuffer: new Map(),
      lastChunkId: -1,
      receivedChunks: 0,
    };
  }, [cleanup]);

  return {
    startStream,
    processChunk,
    handleError,
    getStreamingStats,
    isConnectionHealthy,
    resetStream,
    cleanup,
  };
}

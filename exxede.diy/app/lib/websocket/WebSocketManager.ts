import { createScopedLogger } from '~/utils/logger';

const logger = createScopedLogger('WebSocketManager');

export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: number;
  userId?: string;
  sessionId?: string;
}

export interface WebSocketConfig {
  url: string;
  reconnectAttempts: number;
  reconnectDelay: number;
  heartbeatInterval: number;
  maxMessageSize: number;
}

export type WebSocketEventHandler = (message: WebSocketMessage) => void;
export type WebSocketStatusHandler = (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void;

export class WebSocketManager {
  private ws: WebSocket | null = null;
  private config: WebSocketConfig;
  private eventHandlers: Map<string, WebSocketEventHandler[]> = new Map();
  private statusHandlers: WebSocketStatusHandler[] = [];
  private reconnectAttempts = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private isConnecting = false;
  private isDestroyed = false;

  constructor(config: WebSocketConfig) {
    this.config = config;
  }

  /**
   * Connect to WebSocket server
   */
  async connect(): Promise<void> {
    if (this.isDestroyed) {
      throw new Error('WebSocketManager has been destroyed');
    }

    if (this.isConnecting || this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.isConnecting = true;
    this.notifyStatusChange('connecting');

    try {
      this.ws = new WebSocket(this.config.url);
      
      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      this.ws.onerror = this.handleError.bind(this);

      logger.info('WebSocket connection initiated');
    } catch (error) {
      this.isConnecting = false;
      logger.error('Failed to create WebSocket connection:', error);
      this.notifyStatusChange('error');
      throw error;
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.notifyStatusChange('disconnected');
    logger.info('WebSocket disconnected');
  }

  /**
   * Send message to WebSocket server
   */
  send(type: string, payload: any, options: { userId?: string; sessionId?: string } = {}): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      logger.warn('Cannot send message - WebSocket not connected');
      return;
    }

    const message: WebSocketMessage = {
      type,
      payload,
      timestamp: Date.now(),
      userId: options.userId,
      sessionId: options.sessionId,
    };

    const messageStr = JSON.stringify(message);
    
    if (messageStr.length > this.config.maxMessageSize) {
      logger.error('Message too large:', messageStr.length, 'bytes');
      return;
    }

    try {
      this.ws.send(messageStr);
      logger.debug('Message sent:', type, payload);
    } catch (error) {
      logger.error('Failed to send message:', error);
    }
  }

  /**
   * Register event handler for specific message type
   */
  on(messageType: string, handler: WebSocketEventHandler): void {
    if (!this.eventHandlers.has(messageType)) {
      this.eventHandlers.set(messageType, []);
    }
    this.eventHandlers.get(messageType)!.push(handler);
  }

  /**
   * Remove event handler
   */
  off(messageType: string, handler: WebSocketEventHandler): void {
    const handlers = this.eventHandlers.get(messageType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Register status change handler
   */
  onStatusChange(handler: WebSocketStatusHandler): void {
    this.statusHandlers.push(handler);
  }

  /**
   * Remove status change handler
   */
  offStatusChange(handler: WebSocketStatusHandler): void {
    const index = this.statusHandlers.indexOf(handler);
    if (index > -1) {
      this.statusHandlers.splice(index, 1);
    }
  }

  /**
   * Get current connection status
   */
  getStatus(): 'connecting' | 'connected' | 'disconnected' | 'error' {
    if (this.isConnecting) return 'connecting';
    if (this.ws?.readyState === WebSocket.OPEN) return 'connected';
    if (this.ws?.readyState === WebSocket.CONNECTING) return 'connecting';
    return 'disconnected';
  }

  /**
   * Check if WebSocket is connected
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  /**
   * Destroy WebSocket manager
   */
  destroy(): void {
    this.isDestroyed = true;
    this.disconnect();
    this.eventHandlers.clear();
    this.statusHandlers.length = 0;
    logger.info('WebSocketManager destroyed');
  }

  private handleOpen(event: Event): void {
    this.isConnecting = false;
    this.reconnectAttempts = 0;
    this.notifyStatusChange('connected');
    this.startHeartbeat();
    logger.info('WebSocket connected');
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const message: WebSocketMessage = JSON.parse(event.data);
      
      if (message.type === 'pong') {
        logger.debug('Received pong');
        return;
      }

      logger.debug('Received message:', message.type, message.payload);
      
      const handlers = this.eventHandlers.get(message.type);
      if (handlers) {
        handlers.forEach(handler => {
          try {
            handler(message);
          } catch (error) {
            logger.error('Error in message handler:', error);
          }
        });
      }
    } catch (error) {
      logger.error('Failed to parse WebSocket message:', error);
    }
  }

  private handleClose(event: CloseEvent): void {
    this.ws = null;
    this.isConnecting = false;
    
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }

    if (!this.isDestroyed && this.reconnectAttempts < this.config.reconnectAttempts) {
      this.scheduleReconnect();
    } else {
      this.notifyStatusChange('disconnected');
    }

    logger.info('WebSocket closed:', event.code, event.reason);
  }

  private handleError(event: Event): void {
    logger.error('WebSocket error:', event);
    this.notifyStatusChange('error');
  }

  private scheduleReconnect(): void {
    if (this.isDestroyed) return;

    this.reconnectAttempts++;
    const delay = this.config.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    logger.info(`Scheduling reconnect attempt ${this.reconnectAttempts}/${this.config.reconnectAttempts} in ${delay}ms`);
    
    this.reconnectTimer = setTimeout(() => {
      this.connect().catch(error => {
        logger.error('Reconnection failed:', error);
      });
    }, delay);
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
    }

    this.heartbeatTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.send('ping', {});
      }
    }, this.config.heartbeatInterval);
  }

  private notifyStatusChange(status: 'connecting' | 'connected' | 'disconnected' | 'error'): void {
    this.statusHandlers.forEach(handler => {
      try {
        handler(status);
      } catch (error) {
        logger.error('Error in status handler:', error);
      }
    });
  }
}

// Default WebSocket configuration
export const defaultWebSocketConfig: WebSocketConfig = {
  url: process.env.NODE_ENV === 'production' 
    ? 'wss://exxede.diy/ws' 
    : 'ws://localhost:3001/ws',
  reconnectAttempts: 5,
  reconnectDelay: 1000,
  heartbeatInterval: 30000,
  maxMessageSize: 1024 * 1024, // 1MB
};

// Global WebSocket manager instance
export const webSocketManager = new WebSocketManager(defaultWebSocketConfig);
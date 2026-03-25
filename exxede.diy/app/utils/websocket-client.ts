import { WEBSOCKET_CONFIG } from './constants';

export class WebSocketClient {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private messageHandlers: Set<(data: any) => void> = new Set();
  private closeHandlers: Set<() => void> = new Set();
  private openHandlers: Set<() => void> = new Set();
  private errorHandlers: Set<(error: Event) => void> = new Set();
  private currentPort: number = WEBSOCKET_CONFIG.DEFAULT_PORT;
  private isConnecting = false;

  constructor(private ports: number[] = [8080, 8081, 8082, 3001, 3002]) {
    this.connect();
  }

  private async connect(): Promise<void> {
    if (this.isConnecting || this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.isConnecting = true;

    for (const port of this.ports) {
      try {
        await this.tryConnectToPort(port);
        this.currentPort = port;
        this.reconnectAttempts = 0;
        this.isConnecting = false;

        return;
      } catch (error) {
        console.log(`Failed to connect to WebSocket on port ${port}`);
        continue;
      }
    }

    this.isConnecting = false;
    this.scheduleReconnect();
  }

  private tryConnectToPort(port: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`ws://localhost:${port}`);
      let resolved = false;

      const cleanup = () => {
        ws.removeEventListener('open', onOpen);
        ws.removeEventListener('error', onError);
        ws.removeEventListener('close', onClose);
      };

      const onOpen = () => {
        if (resolved) {
          return;
        }

        resolved = true;
        cleanup();

        this.ws = ws;
        this.setupEventListeners();
        this.openHandlers.forEach((handler) => handler());
        resolve();
      };

      const onError = (error: Event) => {
        if (resolved) {
          return;
        }

        resolved = true;
        cleanup();
        reject(error);
      };

      const onClose = () => {
        if (resolved) {
          return;
        }

        resolved = true;
        cleanup();
        reject(new Error('Connection closed during handshake'));
      };

      ws.addEventListener('open', onOpen);
      ws.addEventListener('error', onError);
      ws.addEventListener('close', onClose);

      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          cleanup();
          ws.close();
          reject(new Error('Connection timeout'));
        }
      }, 5000);
    });
  }

  private setupEventListeners(): void {
    if (!this.ws) {
      return;
    }

    this.ws.addEventListener('message', (event) => {
      try {
        const data = JSON.parse(event.data);
        this.messageHandlers.forEach((handler) => handler(data));
      } catch (error) {
        this.messageHandlers.forEach((handler) => handler(event.data));
      }
    });

    this.ws.addEventListener('close', () => {
      this.closeHandlers.forEach((handler) => handler());
      this.scheduleReconnect();
    });

    this.ws.addEventListener('error', (error) => {
      this.errorHandlers.forEach((handler) => handler(error));
    });
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
    }

    if (this.reconnectAttempts >= WEBSOCKET_CONFIG.MAX_RECONNECT_ATTEMPTS) {
      console.error('Max reconnection attempts reached');
      return;
    }

    const delay = Math.min(WEBSOCKET_CONFIG.RECONNECT_INTERVAL * Math.pow(2, this.reconnectAttempts), 30000);

    this.reconnectAttempts++;
    console.log(`Reconnecting to WebSocket in ${delay}ms (attempt ${this.reconnectAttempts})`);

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }

  onMessage(handler: (data: any) => void): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  onOpen(handler: () => void): () => void {
    this.openHandlers.add(handler);
    return () => this.openHandlers.delete(handler);
  }

  onClose(handler: () => void): () => void {
    this.closeHandlers.add(handler);
    return () => this.closeHandlers.delete(handler);
  }

  onError(handler: (error: Event) => void): () => void {
    this.errorHandlers.add(handler);
    return () => this.errorHandlers.delete(handler);
  }

  send(data: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn('WebSocket not connected, message not sent:', data);
    }
  }

  close(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    this.reconnectAttempts = WEBSOCKET_CONFIG.MAX_RECONNECT_ATTEMPTS;

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  getCurrentPort(): number {
    return this.currentPort;
  }
}

import { WebSocketServer } from 'ws';

export class WebSocketManager {
  private static instance: WebSocketManager;
  private wss: WebSocketServer | null = null;
  private clients: Set<any> = new Set();

  private constructor() {}

  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }

    return WebSocketManager.instance;
  }

  initialize(server: any) {
    this.wss = new WebSocketServer({ server });

    this.wss.on('connection', (ws) => {
      console.log('WebSocket client connected');
      this.clients.add(ws);

      ws.on('close', () => {
        console.log('WebSocket client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });
    });
  }

  broadcast(data: any) {
    const message = JSON.stringify(data);
    this.clients.forEach((client) => {
      if (client.readyState === 1) {
        // WebSocket.OPEN
        try {
          client.send(message);
        } catch (error) {
          console.error('Failed to send WebSocket message:', error);
          this.clients.delete(client);
        }
      }
    });
  }

  getClientCount(): number {
    return this.clients.size;
  }

  handleUpgrade(request: Request, server: any, headers: Headers) {
    // Handle WebSocket upgrade for Cloudflare Workers environment
    server.accept();
    
    this.clients.add(server);
    
    server.addEventListener('message', (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);
        
        // Broadcast to other clients
        this.broadcast(data);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    });
    
    server.addEventListener('close', () => {
      console.log('WebSocket client disconnected');
      this.clients.delete(server);
    });
    
    server.addEventListener('error', (error: Event) => {
      console.error('WebSocket error:', error);
      this.clients.delete(server);
    });
  }
}

export const webSocketManager = WebSocketManager.getInstance();

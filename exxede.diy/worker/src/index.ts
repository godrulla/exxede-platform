import { Router } from 'itty-router';

// Y-WebSocket utils - using safe import with fallback
let setupWSConnection: any;
try {
  setupWSConnection = require('y-websocket/bin/utils').setupWSConnection;
} catch (error) {
  console.warn('y-websocket utils not available, using fallback');
  setupWSConnection = (ws: any, req: any, options: any) => {
    console.log('WebSocket connection established (fallback mode)');
    // Basic WebSocket handling fallback
    ws.addEventListener('message', (event: any) => {
      console.log('WebSocket message received:', event.data);
    });
  };
}

interface Env {
  WEBSOCKET_BUCKET: R2Bucket;
}

// Define the WebSocket router
const router = Router();

// Handle WebSocket upgrade requests
router.get('/websocket', async (request: Request, env: Env, ctx: ExecutionContext) => {
  const upgradeHeader = request.headers.get('Upgrade');
  if (!upgradeHeader || upgradeHeader !== 'websocket') {
    return new Response('Expected Upgrade: websocket', { status: 426 });
  }

  const webSocketPair = new WebSocketPair();
  const [client, server] = Object.values(webSocketPair);

  server.accept();

  setupWSConnection(server, request, { gc: true });

  return new Response(null, { status: 101, webSocket: client });
});

// Catch-all for other requests
router.all('*', () => new Response('Not Found', { status: 404 }));

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return router.handle(request, env, ctx);
  },
};

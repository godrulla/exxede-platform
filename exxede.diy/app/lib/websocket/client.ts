import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';

class YjsClient {
  private doc: Y.Doc;
  private provider: WebsocketProvider | null = null;
  private websocketUrl: string;

  constructor(websocketUrl: string) {
    this.websocketUrl = websocketUrl;
    this.doc = new Y.Doc();
  }

  connect(documentName: string) {
    if (this.provider) {
      this.provider.destroy();
    }

    this.provider = new WebsocketProvider(this.websocketUrl, documentName, this.doc, { connect: true });

    this.provider.on('status', (event: { status: string }) => {
      console.log(`Yjs WebSocket status for ${documentName}: ${event.status}`);
    });

    this.provider.on('sync', (isSynced: boolean) => {
      console.log(`Yjs document ${documentName} synced: ${isSynced}`);
    });

    this.provider.on('update', (update: Uint8Array, origin: any, doc: Y.Doc) => {
      console.log(`Yjs document ${documentName} updated`);
    });
  }

  disconnect() {
    if (this.provider) {
      this.provider.destroy();
      this.provider = null;
    }
  }

  getDoc(): Y.Doc {
    return this.doc;
  }

  getText(key: string = 'codemirror'): Y.Text {
    return this.doc.getText(key);
  }
}

export const yjsClient = new YjsClient(process.env.WEBSOCKET_URL || 'ws://localhost:8787/websocket');

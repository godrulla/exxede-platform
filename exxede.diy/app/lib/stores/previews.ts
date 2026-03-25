import { atom, map, type MapStore } from 'nanostores';
import type { WebContainer } from '@webcontainer/api';

export interface PreviewInfo {
  port: number;
  ready: boolean;
  baseUrl: string;
}

export class PreviewsStore {
  previews: MapStore<Record<number, PreviewInfo>> = map({});
  private webcontainer: Promise<WebContainer>;

  constructor(webcontainer: Promise<WebContainer>) {
    this.webcontainer = webcontainer;
  }

  addPreview(port: number) {
    const currentPreviews = this.previews.get();
    currentPreviews[port] = {
      port,
      ready: false,
      baseUrl: `http://localhost:${port}`,
    };
    this.previews.set({ ...currentPreviews });
  }

  setPreviewReady(port: number, ready: boolean) {
    const currentPreviews = this.previews.get();
    if (currentPreviews[port]) {
      currentPreviews[port].ready = ready;
      this.previews.set({ ...currentPreviews });
    }
  }

  removePreview(port: number) {
    const currentPreviews = this.previews.get();
    delete currentPreviews[port];
    this.previews.set({ ...currentPreviews });
  }
}
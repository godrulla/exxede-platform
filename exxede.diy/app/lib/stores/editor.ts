import { atom, map, type MapStore, type ReadableAtom } from 'nanostores';
import type { FileMap } from './files';

export interface EditorDocument {
  filePath: string;
  value: string;
  scrollPosition?: ScrollPosition;
}

export interface ScrollPosition {
  scrollTop: number;
  scrollLeft: number;
}

export class EditorStore {
  documents: MapStore<Record<string, EditorDocument>> = map({});
  selectedFile: ReadableAtom<string | undefined> = atom(undefined);
  currentDocument: ReadableAtom<EditorDocument | undefined> = atom(undefined);
  private filesStore: any;

  constructor(filesStore: any) {
    this.filesStore = filesStore;
  }

  setDocuments(files: FileMap) {
    const documents: Record<string, EditorDocument> = {};
    
    for (const [filePath, dirent] of Object.entries(files)) {
      if (dirent?.type === 'file') {
        documents[filePath] = {
          filePath,
          value: dirent.content || '',
        };
      }
    }
    
    this.documents.set(documents);
  }

  setSelectedFile(filePath: string | undefined) {
    (this.selectedFile as any).set(filePath);
    
    if (filePath) {
      const docs = this.documents.get();
      const document = docs[filePath];
      (this.currentDocument as any).set(document);
    } else {
      (this.currentDocument as any).set(undefined);
    }
  }

  updateFile(filePath: string, content: string) {
    const docs = this.documents.get();
    const existing = docs[filePath];
    
    if (existing) {
      docs[filePath] = { ...existing, value: content };
      this.documents.set({ ...docs });
    } else {
      docs[filePath] = { filePath, value: content };
      this.documents.set({ ...docs });
    }
  }

  updateScrollPosition(filePath: string, position: ScrollPosition) {
    const docs = this.documents.get();
    const existing = docs[filePath];
    
    if (existing) {
      docs[filePath] = { ...existing, scrollPosition: position };
      this.documents.set({ ...docs });
    }
  }
}
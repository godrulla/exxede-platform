// Locked files persistence stub for Exxede.diy

export interface LockedItem {
  chatId: string;
  path: string;
  type: 'file' | 'folder';
  lockedBy: string;
  timestamp: Date;
}

// Mock data store
const lockedItems: LockedItem[] = [];

// Get all locked items
export function getLockedItems(): LockedItem[] {
  return [...lockedItems];
}

// Check if a file is locked
export function isFileLocked(chatId: string, filePath: string): { locked: boolean; lockedBy?: string } {
  const item = lockedItems.find(
    (item) => item.chatId === chatId && item.path === filePath && item.type === 'file',
  );
  
  return {
    locked: !!item,
    lockedBy: item?.lockedBy,
  };
}

// Check if a folder is locked
export function isFolderLocked(chatId: string, folderPath: string): { locked: boolean; lockedBy?: string } {
  const item = lockedItems.find(
    (item) => item.chatId === chatId && item.path === folderPath && item.type === 'folder',
  );
  
  return {
    locked: !!item,
    lockedBy: item?.lockedBy,
  };
}

// Check if a path is in a locked folder
export function isPathInLockedFolder(chatId: string, filePath: string): { locked: boolean; lockedBy?: string } {
  const lockedFolder = lockedItems.find(
    (item) => item.chatId === chatId && item.type === 'folder' && filePath.startsWith(item.path + '/'),
  );
  
  return {
    locked: !!lockedFolder,
    lockedBy: lockedFolder?.lockedBy,
  };
}

// Lock a file
export function lockFile(chatId: string, filePath: string, lockedBy: string): void {
  const existingIndex = lockedItems.findIndex(
    (item) => item.chatId === chatId && item.path === filePath && item.type === 'file',
  );
  
  if (existingIndex >= 0) {
    lockedItems[existingIndex] = {
      chatId,
      path: filePath,
      type: 'file',
      lockedBy,
      timestamp: new Date(),
    };
  } else {
    lockedItems.push({
      chatId,
      path: filePath,
      type: 'file',
      lockedBy,
      timestamp: new Date(),
    });
  }
}

// Lock a folder
export function lockFolder(chatId: string, folderPath: string, lockedBy: string): void {
  const existingIndex = lockedItems.findIndex(
    (item) => item.chatId === chatId && item.path === folderPath && item.type === 'folder',
  );
  
  if (existingIndex >= 0) {
    lockedItems[existingIndex] = {
      chatId,
      path: folderPath,
      type: 'folder',
      lockedBy,
      timestamp: new Date(),
    };
  } else {
    lockedItems.push({
      chatId,
      path: folderPath,
      type: 'folder',
      lockedBy,
      timestamp: new Date(),
    });
  }
}

// Unlock a file
export function unlockFile(chatId: string, filePath: string): void {
  const index = lockedItems.findIndex(
    (item) => item.chatId === chatId && item.path === filePath && item.type === 'file',
  );
  
  if (index >= 0) {
    lockedItems.splice(index, 1);
  }
}

// Unlock a folder
export function unlockFolder(chatId: string, folderPath: string): void {
  const index = lockedItems.findIndex(
    (item) => item.chatId === chatId && item.path === folderPath && item.type === 'folder',
  );
  
  if (index >= 0) {
    lockedItems.splice(index, 1);
  }
}
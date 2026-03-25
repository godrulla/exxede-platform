import { WORK_DIR } from './constants';

export class PathResolver {
  /**
   * Convert a relative path to container path (simplified)
   */
  static toContainerPath(containerName: string, relativePath: string): string {
    /*
     * For WebContainer, we should work with relative paths from working directory
     * Remove leading slashes and normalize
     */
    const cleanPath = relativePath.replace(/^\/+/, '');
    return cleanPath; // Return as-is for WebContainer
  }

  /**
   * Convert absolute container path to relative path
   */
  static toRelativePath(containerName: string, absolutePath: string): string {
    // Remove any absolute path prefixes and return clean relative path
    let cleanPath = absolutePath.replace(/^\/+/, '');

    // Remove container-specific prefixes if they exist
    const containerPrefix = `projects/${containerName}/`;

    if (cleanPath.startsWith(containerPrefix)) {
      cleanPath = cleanPath.substring(containerPrefix.length);
    }

    // Remove any remaining leading slashes
    return cleanPath.replace(/^\/+/, '');
  }

  /**
   * Check if path is already absolute container path
   */
  static isContainerPath(containerName: string, path: string): boolean {
    return path.startsWith('/');
  }

  /**
   * Normalize path - ensure it's a proper relative path
   */
  static normalizePath(path: string): string {
    if (!path || typeof path !== 'string') {
      return '';
    }

    return path.replace(/^\/+/, '').replace(/\/+/g, '/');
  }

  /**
   * Get container working directory (simplified for WebContainer)
   */
  static getContainerWorkDir(containerName: string): string {
    return '.'; // WebContainer works in its own working directory
  }

  /**
   * Extract directory from file path (alias for getParentDirectory)
   */
  static getDirectory(filePath: string): string {
    return this.getParentDirectory(filePath);
  }

  /**
   * Join paths safely
   */
  static joinPaths(...parts: string[]): string {
    return parts
      .map((part) => part.replace(/^\/+|\/+$/g, ''))
      .filter((part) => part.length > 0)
      .join('/');
  }

  /**
   * Get parent directory of a path
   */
  static getParentDirectory(filePath: string): string {
    const normalized = this.normalizePath(filePath);
    const parts = normalized.split('/');

    if (parts.length <= 1) {
      return ''; // No parent directory
    }

    return parts.slice(0, -1).join('/');
  }

  /**
   * Get filename from path
   */
  static getFileName(filePath: string): string {
    const normalized = this.normalizePath(filePath);
    const parts = normalized.split('/');

    return parts[parts.length - 1] || '';
  }

  /**
   * Check if path is a file (has extension)
   */
  static isFile(path: string): boolean {
    const fileName = this.getFileName(path);
    return fileName.includes('.');
  }

  /**
   * Resolve relative path from one file to another
   */
  static resolvePath(fromPath: string, toPath: string): string {
    const from = this.normalizePath(fromPath);
    const to = this.normalizePath(toPath);

    if (to.startsWith('/')) {
      return to; // Already absolute
    }

    const fromDir = this.getParentDirectory(from);

    return this.joinPaths(fromDir, to);
  }

  /**
   * Ensure path doesn't contain double project prefixes
   */
  static cleanDoublePrefix(containerName: string, path: string): string {
    const doublePrefix = `/projects/${containerName}/projects/${containerName}/`;
    const singlePrefix = `/projects/${containerName}/`;

    if (path.includes(doublePrefix)) {
      return path.replace(doublePrefix, singlePrefix);
    }

    return path;
  }
}

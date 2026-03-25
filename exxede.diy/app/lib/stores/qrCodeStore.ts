import { atom } from 'nanostores';

// QR Code Store for Exxede.diy
export interface QRCodeData {
  id: string;
  url: string;
  type: 'preview' | 'expo' | 'deployment' | 'share' | 'custom';
  title: string;
  description?: string;
  qrCodeDataUrl?: string;
  created: Date;
  expires?: Date;
  isActive: boolean;
  scanCount: number;
  lastScanned?: Date;
}

export interface QRCodeState {
  codes: QRCodeData[];
  activeCodeId: string | null;
  isGenerating: boolean;
  showQRPanel: boolean;
  defaultSize: number;
  errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H';
  includeMargin: boolean;
  backgroundColor: string;
  foregroundColor: string;
  logoUrl?: string;
  logoSize: number;
}

// Default QR code state
const defaultQRCodeState: QRCodeState = {
  codes: [],
  activeCodeId: null,
  isGenerating: false,
  showQRPanel: false,
  defaultSize: 256,
  errorCorrectionLevel: 'M',
  includeMargin: true,
  backgroundColor: '#ffffff',
  foregroundColor: '#000000',
  logoSize: 24,
};

// Store atom
export const qrCodeStore = atom<QRCodeState>(defaultQRCodeState);

// Expo URL atom for backwards compatibility
export const expoUrlAtom = atom<string>('');

// QR Code management
export function generateQRCode(
  url: string,
  type: QRCodeData['type'],
  title: string,
  description?: string,
  expiryHours?: number,
): string {
  const state = qrCodeStore.get();
  const id = `qr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const expires = expiryHours ? new Date(Date.now() + expiryHours * 60 * 60 * 1000) : undefined;

  const qrCode: QRCodeData = {
    id,
    url,
    type,
    title,
    description,
    created: new Date(),
    expires,
    isActive: true,
    scanCount: 0,
  };

  qrCodeStore.set({
    ...state,
    codes: [...state.codes, qrCode],
    activeCodeId: id,
    isGenerating: true,
  });

  // Generate QR code data URL (this would typically use a QR code library)
  generateQRCodeDataUrl(id, url);

  return id;
}

async function generateQRCodeDataUrl(id: string, url: string): Promise<void> {
  const state = qrCodeStore.get();

  try {
    /*
     * In a real implementation, you would use a QR code library like 'qrcode'
     * For now, we'll create a placeholder
     */
    const qrCodeDataUrl = await createQRCodeDataUrl(url, {
      width: state.defaultSize,
      height: state.defaultSize,
      errorCorrectionLevel: state.errorCorrectionLevel,
      margin: state.includeMargin ? 4 : 0,
      color: {
        dark: state.foregroundColor,
        light: state.backgroundColor,
      },
    });

    const updatedCodes = state.codes.map((code) => (code.id === id ? { ...code, qrCodeDataUrl } : code));

    qrCodeStore.set({
      ...qrCodeStore.get(),
      codes: updatedCodes,
      isGenerating: false,
    });
  } catch (error) {
    console.error('Failed to generate QR code:', error);
    qrCodeStore.set({
      ...qrCodeStore.get(),
      isGenerating: false,
    });
  }
}

// Placeholder QR code generation (replace with actual QR library)
async function createQRCodeDataUrl(
  text: string,
  options: {
    width: number;
    height: number;
    errorCorrectionLevel: string;
    margin: number;
    color: { dark: string; light: string };
  },
): Promise<string> {
  /*
   * This is a placeholder - in reality you'd use a library like 'qrcode'
   * For now, create a simple SVG placeholder
   */
  const svg = `
    <svg width="${options.width}" height="${options.height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${options.color.light}"/>
      <rect x="20%" y="20%" width="60%" height="60%" fill="${options.color.dark}"/>
      <text x="50%" y="95%" text-anchor="middle" font-size="12" fill="${options.color.dark}">QR Code</text>
    </svg>
  `;

  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function updateQRCode(id: string, updates: Partial<QRCodeData>): void {
  const state = qrCodeStore.get();
  const updatedCodes = state.codes.map((code) => (code.id === id ? { ...code, ...updates } : code));

  qrCodeStore.set({
    ...state,
    codes: updatedCodes,
  });
}

export function deleteQRCode(id: string): void {
  const state = qrCodeStore.get();
  const updatedCodes = state.codes.filter((code) => code.id !== id);
  const newActiveId = state.activeCodeId === id ? null : state.activeCodeId;

  qrCodeStore.set({
    ...state,
    codes: updatedCodes,
    activeCodeId: newActiveId,
  });
}

export function setActiveQRCode(id: string | null): void {
  const state = qrCodeStore.get();
  qrCodeStore.set({
    ...state,
    activeCodeId: id,
  });
}

export function incrementScanCount(id: string): void {
  const state = qrCodeStore.get();
  const updatedCodes = state.codes.map((code) =>
    code.id === id
      ? {
          ...code,
          scanCount: code.scanCount + 1,
          lastScanned: new Date(),
        }
      : code,
  );

  qrCodeStore.set({
    ...state,
    codes: updatedCodes,
  });
}

// Expo-specific functions
export function generateExpoQRCode(url: string): string {
  expoUrlAtom.set(url);
  return generateQRCode(url, 'expo', 'Expo Development Server', 'Scan to open in Expo Go app');
}

export function clearExpoQRCode(): void {
  expoUrlAtom.set('');

  const state = qrCodeStore.get();
  const expoCode = state.codes.find((code) => code.type === 'expo');

  if (expoCode) {
    deleteQRCode(expoCode.id);
  }
}

// Preview functions
export function generatePreviewQRCode(url: string, title: string): string {
  return generateQRCode(url, 'preview', title, 'Scan to preview this project');
}

// Deployment functions
export function generateDeploymentQRCode(url: string, deploymentName: string): string {
  return generateQRCode(url, 'deployment', `Deployment: ${deploymentName}`, 'Scan to view deployed application');
}

// Share functions
export function generateShareQRCode(url: string, projectName: string): string {
  return generateQRCode(
    url,
    'share',
    `Share: ${projectName}`,
    'Scan to view shared project',
    24, // Expires in 24 hours
  );
}

// Panel management
export function showQRPanel(): void {
  const state = qrCodeStore.get();
  qrCodeStore.set({
    ...state,
    showQRPanel: true,
  });
}

export function hideQRPanel(): void {
  const state = qrCodeStore.get();
  qrCodeStore.set({
    ...state,
    showQRPanel: false,
  });
}

export function toggleQRPanel(): void {
  const state = qrCodeStore.get();
  qrCodeStore.set({
    ...state,
    showQRPanel: !state.showQRPanel,
  });
}

// Settings
export function updateQRSettings(
  settings: Partial<
    Pick<
      QRCodeState,
      | 'defaultSize'
      | 'errorCorrectionLevel'
      | 'includeMargin'
      | 'backgroundColor'
      | 'foregroundColor'
      | 'logoUrl'
      | 'logoSize'
    >
  >,
): void {
  const state = qrCodeStore.get();
  qrCodeStore.set({
    ...state,
    ...settings,
  });
}

// Cleanup expired QR codes
export function cleanupExpiredQRCodes(): void {
  const state = qrCodeStore.get();
  const now = new Date();

  const activeCodes = state.codes.filter((code) => !code.expires || code.expires > now);

  qrCodeStore.set({
    ...state,
    codes: activeCodes,
  });
}

// Get functions
export function getActiveQRCode(): QRCodeData | null {
  const state = qrCodeStore.get();
  return state.codes.find((code) => code.id === state.activeCodeId) || null;
}

export function getQRCodeByType(type: QRCodeData['type']): QRCodeData[] {
  const state = qrCodeStore.get();
  return state.codes.filter((code) => code.type === type);
}

export function getQRCodeStats() {
  const state = qrCodeStore.get();
  const totalScans = state.codes.reduce((sum, code) => sum + code.scanCount, 0);
  const activeCount = state.codes.filter((code) => code.isActive).length;
  const expiredCount = state.codes.filter((code) => code.expires && code.expires < new Date()).length;

  return {
    totalCodes: state.codes.length,
    activeCodes: activeCount,
    expiredCodes: expiredCount,
    totalScans,
    averageScans: state.codes.length > 0 ? totalScans / state.codes.length : 0,
  };
}

// Export/Import
export function exportQRCodes(): string {
  const state = qrCodeStore.get();
  return JSON.stringify(state.codes, null, 2);
}

export function importQRCodes(jsonData: string): void {
  try {
    const codes = JSON.parse(jsonData) as QRCodeData[];
    const state = qrCodeStore.get();

    // Validate imported data
    const validCodes = codes.filter((code) => code.id && code.url && code.type && code.title);

    qrCodeStore.set({
      ...state,
      codes: [...state.codes, ...validCodes],
    });
  } catch (error) {
    console.error('Failed to import QR codes:', error);
  }
}

// Initialize QR code store
export function initializeQRCodeStore(): void {
  // Clean up expired codes on initialization
  cleanupExpiredQRCodes();

  // Set up periodic cleanup (every hour)
  if (typeof window !== 'undefined') {
    setInterval(cleanupExpiredQRCodes, 60 * 60 * 1000);
  }
}

// URL validation
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// Generate QR code for current page
export function generateCurrentPageQRCode(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const currentUrl = window.location.href;
  const title = document.title || 'Current Page';

  return generateQRCode(currentUrl, 'share', title, 'Scan to open this page');
}

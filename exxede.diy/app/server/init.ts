let initialized = false;

export async function initializeServer() {
  if (initialized || typeof window !== 'undefined') {
    return; // Already initialized or in browser
  }

  try {
    console.log('Initializing server services...');

    initialized = true;
    console.log('Server services initialized successfully');
  } catch (error) {
    console.error('Failed to initialize server services:', error);
    throw error;
  }
}

export function isServerInitialized(): boolean {
  return initialized;
}

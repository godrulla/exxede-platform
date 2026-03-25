import { RemixBrowser } from '@remix-run/react';
import { startTransition } from 'react';
import { hydrateRoot } from 'react-dom/client';

// Prevent SES lockdown from breaking the application
if (typeof window !== 'undefined') {
  // Disable SES if it exists
  try {
    if ('lockdown' in window) {
      console.warn('SES lockdown detected, attempting to bypass...');

      // Don't call lockdown to prevent freezing of globals
    }
  } catch (error) {
    console.warn('SES lockdown handling error:', error);
  }
}

startTransition(() => {
  const root = document.getElementById('root');

  if (!root) {
    throw new Error('Root element not found');
  }

  hydrateRoot(root, <RemixBrowser />);
});

import type { ActionFunction } from '@remix-run/cloudflare';
import { webContainerManager } from '~/lib/web-container/manager';

export const action: ActionFunction = async ({ request }) => {
  try {
    const { containerName } = await request.json();

    if (!containerName) {
      return new Response(JSON.stringify({ error: 'Container name is required.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // For now, return error since this functionality is not implemented
    throw new Error('Project zip functionality is not yet implemented');
  } catch (error) {
    console.error('Project zip API error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

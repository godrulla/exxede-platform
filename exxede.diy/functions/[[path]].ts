// Cloudflare Pages Function for Remix SSR
// This handles all routes for the Remix application
import type { ServerBuild } from '@remix-run/cloudflare';
import { createPagesFunctionHandler } from '@remix-run/cloudflare-pages';

// Define the onRequest handler for Cloudflare Pages Functions
export const onRequest: PagesFunction = async (context) => {
  try {
    // Import the server build with a simplified approach
    let serverBuildModule;
    try {
      serverBuildModule = await import('../build/server/index.js');
    } catch (importError) {
      // Fallback for development or when build doesn't exist
      console.warn('Server build not found, falling back to development mode:', importError);
      return new Response('Build not found. Please run `npm run build` first.', { 
        status: 503,
        headers: { 'Content-Type': 'text/plain' }
      });
    }
    
    // Extract the server build
    const serverBuild: ServerBuild = 
      serverBuildModule.default || 
      serverBuildModule as unknown as ServerBuild;

    // Create the Remix handler
    const handler = createPagesFunctionHandler({
      build: serverBuild,
      mode: (context.env as any).NODE_ENV === 'development' ? 'development' : 'production',
      getLoadContext: (context) => ({
        cloudflare: {
          env: context.env,
          cf: context.request.cf,
          ctx: context,
          caches: caches,
        },
        env: context.env,
      }),
    });

    // Handle the request
    return await handler(context);
    
  } catch (error) {
    // Log error for debugging
    console.error('CF Pages Function Error:', error);
    
    // Return static fallback for non-API routes
    const url = new URL(context.request.url);
    
    // For API routes, return proper error
    if (url.pathname.startsWith('/api/')) {
      return new Response(
        JSON.stringify({ error: 'Server function temporarily unavailable' }),
        { 
          status: 503,
          headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-cache',
          },
        }
      );
    }
    
    // For other routes, serve the static index.html
    return context.env.ASSETS.fetch(context.request);
  }
};
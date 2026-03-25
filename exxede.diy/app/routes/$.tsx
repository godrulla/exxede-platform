import type { LoaderFunctionArgs, ActionFunctionArgs } from '@remix-run/cloudflare';

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);

  // Handle Chrome DevTools requests
  if (url.pathname === '/.well-known/appspecific/com.chrome.devtools.json') {
    return new Response('{}', {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  // Return 404 for all other unmatched routes
  throw new Response('Not Found', { status: 404 });
}

export async function action({ request }: ActionFunctionArgs) {
  // Handle unmatched POST requests
  throw new Response('Not Found', { status: 404 });
}

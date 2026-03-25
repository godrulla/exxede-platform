import type { LinksFunction } from '@remix-run/cloudflare';
import { Links, Meta, Scripts, ScrollRestoration } from '@remix-run/react';
import tailwindReset from '@unocss/reset/tailwind-compat.css?url';
import { stripIndents } from './utils/stripIndent';
import { createHead } from 'remix-island';
import { useEffect } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Outlet } from '@remix-run/react';
import { initializeTheme } from './lib/theme/theme-system';
import { initializePerformanceUtils } from './lib/performance/performance-utils';

import reactToastifyStyles from 'react-toastify/dist/ReactToastify.css?url';
import globalStyles from './styles/index.scss?url';
import themeStyles from './styles/theme.scss?url';
import xtermStyles from '@xterm/xterm/css/xterm.css?url';

import 'virtual:uno.css';

import { links as auroraLinks } from './components/ui/AuroraBackground';

export const links: LinksFunction = () => [
  ...auroraLinks(),
  {
    rel: 'icon',
    href: '/favicon.svg',
    type: 'image/svg+xml',
  },
  { rel: 'stylesheet', href: reactToastifyStyles },
  { rel: 'stylesheet', href: tailwindReset },
  { rel: 'stylesheet', href: themeStyles },
  { rel: 'stylesheet', href: globalStyles },
  { rel: 'stylesheet', href: xtermStyles },
  {
    rel: 'preconnect',
    href: 'https://fonts.googleapis.com',
  },
  {
    rel: 'preconnect',
    href: 'https://fonts.gstatic.com',
    crossOrigin: 'anonymous',
  },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&display=swap',
  },
];

const inlineThemeCode = stripIndents`
  setTutorialKitTheme();

  function setTutorialKitTheme() {
    let theme = 'dark';

    document.querySelector('html')?.setAttribute('data-theme', theme);
  }
`;

export const Head = createHead(() => (
  <>
    <meta charSet="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <Meta />
    <Links />
    <script dangerouslySetInnerHTML={{ __html: inlineThemeCode }} />
  </>
));

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ErrorBoundary>{children}</ErrorBoundary>
      <ScrollRestoration />
      <Scripts />
    </>
  );
}

function App() {
  useEffect(() => {
    // Initialize theme system on app load
    initializeTheme();

    // Initialize performance monitoring
    initializePerformanceUtils();
  }, []);

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
}

export { Layout };
export default App;

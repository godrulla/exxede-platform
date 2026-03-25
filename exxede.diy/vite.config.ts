import { cloudflareDevProxyVitePlugin as remixCloudflareDevProxy, vitePlugin as remixVitePlugin } from '@remix-run/dev';
import UnoCSS from 'unocss/vite';
import { defineConfig, type ViteDevServer } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { optimizeCssModules } from 'vite-plugin-optimize-css-modules';
import tsconfigPaths from 'vite-tsconfig-paths';
import * as dotenv from 'dotenv';
import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load environment variables from .env.local first, then .env
dotenv.config({ path: '.env.local' });
dotenv.config();

// Cache git info to avoid expensive execSync calls on every build
let gitInfoCache: any = null;

// Get detailed git info with fallbacks (cached)
const getGitInfo = () => {
  if (gitInfoCache) {
    return gitInfoCache;
  }

  // Check if we're in a CI/CD environment and use environment variables if available
  if (process.env.CF_PAGES || process.env.CI) {
    gitInfoCache = {
      commitHash: process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || 'ci-build',
      branch: process.env.CF_PAGES_BRANCH || process.env.GITHUB_REF_NAME || 'main',
      commitTime: new Date().toISOString(),
      author: 'CI/CD',
      email: 'ci@exxede.diy',
      remoteUrl: 'https://github.com/exxede/exxede.diy',
      repoName: 'exxede.diy',
    };
    return gitInfoCache;
  }

  try {
    // Use a single git command to get multiple pieces of info at once
    const gitOutput = execSync('git log -1 --format="%H|%h|%cd|%an|%ae"', { 
      timeout: 5000, // 5 second timeout
      stdio: 'pipe' 
    }).toString().trim();
    const [fullHash, shortHash, commitTime, author, email] = gitOutput.split('|');
    
    const branch = execSync('git rev-parse --abbrev-ref HEAD', { 
      timeout: 5000, 
      stdio: 'pipe' 
    }).toString().trim();
    
    const remoteUrl = execSync('git config --get remote.origin.url', { 
      timeout: 5000, 
      stdio: 'pipe' 
    }).toString().trim();
    
    gitInfoCache = {
      commitHash: shortHash || 'local-dev',
      branch: branch || 'main',
      commitTime: commitTime || new Date().toISOString(),
      author: author || 'developer',
      email: email || 'dev@exxede.diy',
      remoteUrl: remoteUrl || 'https://github.com/exxede/exxede.diy',
      repoName: (remoteUrl || 'exxede.diy')
        .replace(/^.*github.com[:/]/, '')
        .replace(/\.git$/, '') || 'exxede.diy',
    };
    
    return gitInfoCache;
  } catch (error) {
    console.warn('Git info extraction failed, using fallback values:', (error as Error).message);
    gitInfoCache = {
      commitHash: process.env.NODE_ENV === 'production' ? 'prod-build' : 'dev-build',
      branch: 'main',
      commitTime: new Date().toISOString(),
      author: 'exxede.diy',
      email: 'maintainers@exxede.diy',
      remoteUrl: 'https://github.com/exxede/exxede.diy',
      repoName: 'exxede.diy',
    };
    
    return gitInfoCache;
  }
};

// Cache package.json info to avoid repeated file reads
let packageJsonCache: any = null;

// Read package.json with detailed dependency info (cached)
const getPackageJson = () => {
  if (packageJsonCache) {
    return packageJsonCache;
  }

  try {
    const pkgPath = join(process.cwd(), 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));

    packageJsonCache = {
      name: pkg.name,
      description: pkg.description,
      license: pkg.license,
      dependencies: pkg.dependencies || {},
      devDependencies: pkg.devDependencies || {},
      peerDependencies: pkg.peerDependencies || {},
      optionalDependencies: pkg.optionalDependencies || {},
    };
    
    return packageJsonCache;
  } catch {
    packageJsonCache = {
      name: 'exxede.diy',
      description: 'A DIY LLM interface',
      license: 'MIT',
      dependencies: {},
      devDependencies: {},
      peerDependencies: {},
      optionalDependencies: {},
    };
    
    return packageJsonCache;
  }
};

const pkg = getPackageJson();
const gitInfo = getGitInfo();

export default defineConfig((config) => {
  return {
    server: {
      watch: {
        // Exclude large files from hot reload and reduce memory usage
        ignored: [
          '**/website-templates.ts',
          '**/additional-website-templates.ts',
          '**/file-templates.ts',
          '**/template-registry.ts',
          '**/templates/**',
          '**/node_modules/**',
          '**/firebase/**',
          '**/dataconnect/**',
          '**/functions/**'
        ]
      }
    },
    resolve: {
      alias: {
      },
    },
    define: {
      __COMMIT_HASH: JSON.stringify(gitInfo.commitHash),
      __GIT_BRANCH: JSON.stringify(gitInfo.branch),
      __GIT_COMMIT_TIME: JSON.stringify(gitInfo.commitTime),
      __GIT_AUTHOR: JSON.stringify(gitInfo.author),
      __GIT_EMAIL: JSON.stringify(gitInfo.email),
      __GIT_REMOTE_URL: JSON.stringify(gitInfo.remoteUrl),
      __GIT_REPO_NAME: JSON.stringify(gitInfo.repoName),
      __APP_VERSION: JSON.stringify(process.env.npm_package_version),
      __PKG_NAME: JSON.stringify(pkg.name),
      __PKG_DESCRIPTION: JSON.stringify(pkg.description),
      __PKG_LICENSE: JSON.stringify(pkg.license),
      __PKG_DEPENDENCIES: JSON.stringify(pkg.dependencies),
      __PKG_DEV_DEPENDENCIES: JSON.stringify(pkg.devDependencies),
      __PKG_PEER_DEPENDENCIES: JSON.stringify(pkg.peerDependencies),
      __PKG_OPTIONAL_DEPENDENCIES: JSON.stringify(pkg.optionalDependencies),
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
    },
    build: {
      target: 'esnext',
      minify: process.env.NODE_ENV === 'production' ? 'esbuild' : false,
      // Additional memory optimizations for CF Pages
      emptyOutDir: true,
      reportCompressedSize: false, // Skip gzip size reporting to save memory
      cssMinify: true,
      // Cloudflare Pages memory constraints
      chunkSizeWarningLimit: 1000,
      assetsInlineLimit: 4096, // Inline small assets
      rollupOptions: {
        treeshake: 'recommended',
        external: [
          '@stripe/stripe-js',
          // Externalize packages that aren't needed for initial load
          'electron',
          'electron-store',
          'electron-updater',
          'electron-log',
          'ws', // Exclude ws from client bundle
        ],
        output: {
          // More aggressive chunking to reduce memory pressure
          manualChunks: (id) => {
            // Node modules chunking
            if (id.includes('node_modules')) {
              // AI SDK packages
              if (id.includes('@ai-sdk/anthropic')) return 'ai-anthropic';
              if (id.includes('@ai-sdk/openai')) return 'ai-openai';
              if (id.includes('@ai-sdk/google')) return 'ai-google';
              if (id.includes('@ai-sdk/groq')) return 'ai-groq';
              if (id.includes('@ai-sdk/')) return 'ai-misc';
              
              // CodeMirror packages
              if (id.includes('@codemirror/state') || id.includes('@codemirror/view') || id.includes('@codemirror/language')) return 'codemirror-core';
              if (id.includes('@codemirror/lang-')) return 'codemirror-langs';
              if (id.includes('@codemirror/')) return 'codemirror-misc';
              
              // UI libraries
              if (id.includes('@radix-ui/')) return 'ui-radix';
              if (id.includes('framer-motion')) return 'ui-motion';
              if (id.includes('react-beautiful-dnd') || id.includes('react-dnd')) return 'ui-dnd';
              if (id.includes('react-') && !id.includes('react/') && !id.includes('react-dom/')) return 'ui-react';
              
              // Core React
              if (id.includes('react/') || id.includes('react-dom/')) return 'react-core';
              
              // Remix
              if (id.includes('@remix-run/')) return 'remix-core';
              
              // Firebase
              if (id.includes('firebase') || id.includes('@firebase/')) return 'firebase';
              
              // Other large packages
              if (id.includes('xterm')) return 'terminal';
              if (id.includes('chart.js')) return 'charts';
              
              // Generic vendor chunk for remaining
              return 'vendor';
            }
          }
        },
        // Reduce rollup memory usage
        maxParallelFileOps: 1,
      },
      // Disable source maps in production to save memory
      sourcemap: false,
    },
    optimizeDeps: {
      include: ['y-codemirror.next'],
    },
    plugins: [
      nodePolyfills({
        include: ['buffer', 'process', 'util', 'stream', 'url', 'querystring'],
        globals: {
          Buffer: true,
          process: true,
          global: true,
        },
        protocolImports: true,
        exclude: ['child_process', 'fs', 'path'], // Exclude fs and path from client polyfills
      }),
      {
        name: 'buffer-polyfill',
        transform(code, id) {
          if (id.includes('env.mjs')) {
            return {
              code: `import { Buffer } from 'buffer';\n${code}`,
              map: null,
            };
          }

          return null;
        },
      },
      {
        name: 'util-polyfill',
        config(config) {
          config.define = config.define || {};
          config.define['process.version'] = JSON.stringify('v18.0.0');
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
            res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
            next();
          });
        },
      },
      config.mode !== 'test' && remixCloudflareDevProxy(),
      remixVitePlugin({
        future: {
          v3_fetcherPersist: true,
          v3_relativeSplatPath: true,
          v3_throwAbortReason: true,
          v3_lazyRouteDiscovery: true,
        },
        serverBundles: ({ branch }) => {
          // Return a single bundle for all routes
          return 'single';
        },
      }),
      UnoCSS(),
      tsconfigPaths(),
      chrome129IssuePlugin(),
      config.mode === 'production' && optimizeCssModules({ apply: 'build' }),
    ],
    envPrefix: [
      'VITE_',
      'OPENAI_LIKE_API_BASE_URL',
      'OLLAMA_API_BASE_URL',
      'LMSTUDIO_API_BASE_URL',
      'TOGETHER_API_BASE_URL',
    ],
    ssr: {
      noExternal: ['y-codemirror.next'],
      external: ['ws', 'fs/promises', 'path'],
    },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'legacy',
          silenceDeprecations: ['legacy-js-api'],
        },
      },
    },
  };
});

function chrome129IssuePlugin() {
  return {
    name: 'chrome129IssuePlugin',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        const raw = req.headers['user-agent']?.match(/Chrom(e|ium)\/([0-9]+)\./);

        if (raw) {
          const version = parseInt(raw[2], 10);

          if (version === 129) {
            res.setHeader('content-type', 'text/html');
            res.end(
              '<body><h1>Please use Chrome Canary for testing.</h1><p>Chrome 129 has an issue with JavaScript modules & Vite local development, see <a href="https://github.com/stackblitz/bolt.new/issues/86#issuecomment-2395519258">for more information.</a></p><p><b>Note:</b> This only impacts <u>local development</u>. `pnpm run build` and `pnpm run start` will work fine in this browser.</p></body>',
            );

            return;
          }
        }

        next();
      });
    },
  };
}
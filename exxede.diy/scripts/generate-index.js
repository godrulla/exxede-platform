#!/usr/bin/env node

/**
 * Generate index.html for Cloudflare Pages deployment
 * This creates a fallback HTML file when SSR functions are not available
 */

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = join(__dirname, '..');

function generateIndexHtml() {
  const buildClientDir = join(ROOT_DIR, 'build', 'client');
  const manifestPath = join(buildClientDir, '.vite', 'manifest.json');
  
  // Check if build exists
  if (!existsSync(buildClientDir)) {
    console.error('Build directory not found. Run `npm run build` first.');
    process.exit(1);
  }
  
  let manifest = {};
  
  // Try to read the vite manifest for actual asset names
  if (existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
    } catch (error) {
      console.warn('Could not read Vite manifest, using fallback asset names');
    }
  }
  
  // Get actual asset names from manifest or use defaults
  const getAssetPath = (key) => {
    if (manifest[key]) {
      return `/assets/${manifest[key].file}`;
    }
    return `/assets/${key}`; // fallback
  };
  
  // Find CSS and JS files
  const cssFiles = [];
  const jsFiles = [];
  
  // Look for entry points in manifest
  if (manifest['app/entry.client.tsx']) {
    const entry = manifest['app/entry.client.tsx'];
    if (entry.css) {
      cssFiles.push(...entry.css.map(css => `/assets/${css}`));
    }
    jsFiles.push(`/assets/${entry.file}`);
  }
  
  if (manifest['app/root.tsx']) {
    const root = manifest['app/root.tsx'];
    if (root.css) {
      cssFiles.push(...root.css.map(css => `/assets/${css}`));
    }
  }
  
  // Fallback CSS files (if manifest doesn't have them)
  const fallbackCssFiles = [
    '/assets/root-YFoGoUAg.css',
    '/assets/index-CqS74drU.css',
    '/assets/tailwind-compat-Bwh-BmjE.css'
  ];
  
  const fallbackJsFiles = [
    '/assets/entry.client-ppjKZ0zu.js'
  ];
  
  const finalCssFiles = cssFiles.length > 0 ? cssFiles : fallbackCssFiles;
  const finalJsFiles = jsFiles.length > 0 ? jsFiles : fallbackJsFiles;
  
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Exxede.diy - AI-Powered Full-Stack Web Development</title>
    <meta name="description" content="AI-powered full-stack web development platform that enables users to create, edit, and deploy web applications through natural language interactions.">
    
    <!-- Favicon -->
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    
    <!-- CSS -->
${finalCssFiles.map(css => `    <link rel="stylesheet" href="${css}">`).join('\n')}
    
    <!-- Preload critical resources -->
${finalJsFiles.map(js => `    <link rel="modulepreload" href="${js}">`).join('\n')}
    
    <style>
        /* Critical CSS for initial load */
        body {
            margin: 0;
            padding: 0;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: #0f0f0f;
            color: #ffffff;
        }
        
        .loading-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            text-align: center;
            padding: 2rem;
        }
        
        .loading-spinner {
            width: 40px;
            height: 40px;
            border: 3px solid #333;
            border-top: 3px solid #3b82f6;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-bottom: 1rem;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        
        .error-message {
            background: #ef4444;
            color: white;
            padding: 1rem;
            border-radius: 8px;
            margin-top: 1rem;
            display: none;
        }
        
        /* Hide loading when React takes over */
        .app-loaded .loading-container {
            display: none;
        }
    </style>
</head>
<body>
    <div id="root">
        <div class="loading-container">
            <div class="loading-spinner"></div>
            <h1>Exxede.diy</h1>
            <p>Loading AI-powered development platform...</p>
            <div id="error-message" class="error-message">
                <p><strong>Loading Error:</strong> The application failed to initialize.</p>
                <p>This might be a temporary issue. Please try refreshing the page.</p>
                <p>If the problem persists, the server-side rendering function may need configuration.</p>
            </div>
        </div>
    </div>
    
    <script>
        // Error handling for module loading
        window.addEventListener('error', function(e) {
            const errorDiv = document.getElementById('error-message');
            if (errorDiv) {
                errorDiv.style.display = 'block';
            }
            console.error('Application loading error:', e);
        });
        
        // Timeout fallback
        setTimeout(function() {
            if (document.querySelector('.loading-container') && document.querySelector('.loading-container').style.display !== 'none') {
                const errorDiv = document.getElementById('error-message');
                if (errorDiv) {
                    errorDiv.style.display = 'block';
                }
            }
        }, 15000); // 15 second timeout
        
        // Theme initialization
        function setExxedeTheme() {
            let theme = localStorage.getItem('exxede_theme');
            if (!theme) {
                theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            }
            document.documentElement.setAttribute('data-theme', theme);
        }
        setExxedeTheme();
    </script>
    
    <!-- Load the Remix client -->
${finalJsFiles.map(js => `    <script type="module" src="${js}"></script>`).join('\n')}
</body>
</html>`;

  const indexPath = join(buildClientDir, 'index.html');
  writeFileSync(indexPath, html, 'utf-8');
  
  // Generate _redirects file for Cloudflare Pages
  const redirectsContent = `# Cloudflare Pages redirects for Remix SPA with SSR fallback

# API routes - handle through functions
/api/* 200

# Static assets - serve directly
/assets/* 200
/favicon* 200
/logo* 200
/icons/* 200
/apple-touch-icon* 200
/manifest* 200
/robots.txt 200
/sitemap.xml 200

# All other routes - handle through functions or fallback to index.html
/* 200`;

  const redirectsPath = join(buildClientDir, '_redirects');
  writeFileSync(redirectsPath, redirectsContent, 'utf-8');
  
  // Copy _headers file for CSP configuration
  const headersSourcePath = join(ROOT_DIR, 'public', '_headers');
  const headersDestPath = join(buildClientDir, '_headers');
  
  if (existsSync(headersSourcePath)) {
    const headersContent = readFileSync(headersSourcePath, 'utf-8');
    writeFileSync(headersDestPath, headersContent, 'utf-8');
    console.log('✅ Generated _headers for Cloudflare Pages CSP');
    console.log(`📄 File: ${headersDestPath}`);
  }

  console.log('✅ Generated index.html for Cloudflare Pages');
  console.log(`📄 File: ${indexPath}`);
  console.log('✅ Generated _redirects for Cloudflare Pages routing');
  console.log(`📄 File: ${redirectsPath}`);
  console.log(`🎨 CSS files: ${finalCssFiles.length}`);
  console.log(`📜 JS files: ${finalJsFiles.length}`);
}

// Run the generator
try {
  generateIndexHtml();
} catch (error) {
  console.error('❌ Failed to generate index.html:', error.message);
  process.exit(1);
}
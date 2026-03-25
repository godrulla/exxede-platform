#!/usr/bin/env node

/**
 * Build Health Check Script for Exxede.diy
 * Verifies that the build output is correct and deployment-ready
 */

import { existsSync, statSync, readFileSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = join(__dirname, '..');

// Colors for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m'
};

function log(color, prefix, message) {
  console.log(`${color}[${prefix}]${colors.reset} ${message}`);
}

function info(message) { log(colors.blue, 'INFO', message); }
function success(message) { log(colors.green, 'SUCCESS', message); }
function warning(message) { log(colors.yellow, 'WARNING', message); }
function error(message) { log(colors.red, 'ERROR', message); }

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function checkBuildOutput() {
  info('🔍 Checking build output...');
  
  const buildDir = join(ROOT_DIR, 'build');
  const clientDir = join(buildDir, 'client');
  const serverDir = join(buildDir, 'server');
  
  let hasErrors = false;

  // Check if build directories exist
  if (!existsSync(buildDir)) {
    error('Build directory does not exist. Run `npm run build` first.');
    return false;
  }

  if (!existsSync(clientDir)) {
    error('Client build directory does not exist.');
    hasErrors = true;
  } else {
    success('Client build directory exists');
    
    // Check client files
    const clientFiles = readdirSync(clientDir);
    info(`Client build contains ${clientFiles.length} files/directories`);
    
    // Check for critical client files
    const requiredClientFiles = ['assets', 'index.html'];
    for (const file of requiredClientFiles) {
      const filePath = join(clientDir, file);
      if (existsSync(filePath)) {
        success(`✓ ${file} exists`);
      } else {
        error(`✗ ${file} is missing`);
        hasErrors = true;
      }
    }
    
    // Check for essential static files
    const staticFiles = ['favicon.ico', 'favicon.svg'];
    for (const file of staticFiles) {
      const filePath = join(clientDir, file);
      if (existsSync(filePath)) {
        success(`✓ ${file} exists`);
      } else {
        warning(`⚠ ${file} is missing (recommended for SEO)`);
      }
    }
    
    // Check client build size
    const clientSize = getDirectorySize(clientDir);
    info(`Client build size: ${formatBytes(clientSize)}`);
    
    if (clientSize > 50 * 1024 * 1024) { // 50MB
      warning('Client build size is quite large. Consider optimizing.');
    }
  }

  if (!existsSync(serverDir)) {
    error('Server build directory does not exist.');
    hasErrors = true;
  } else {
    success('Server build directory exists');
    
    // Check for server entry point
    const serverFiles = ['index.js', 'remix.js', 'server.js'];
    let serverEntryFound = false;
    
    for (const file of serverFiles) {
      const filePath = join(serverDir, file);
      if (existsSync(filePath)) {
        success(`✓ Server entry point: ${file}`);
        serverEntryFound = true;
        
        // Check if it's a valid JS file
        try {
          const content = readFileSync(filePath, 'utf-8');
          if (content.includes('export') || content.includes('module.exports')) {
            success(`✓ ${file} appears to be a valid module`);
          } else {
            warning(`⚠ ${file} might not be a valid module`);
          }
        } catch (err) {
          error(`✗ Could not read ${file}: ${err.message}`);
          hasErrors = true;
        }
        break;
      }
    }
    
    if (!serverEntryFound) {
      error('No server entry point found. Expected one of: ' + serverFiles.join(', '));
      hasErrors = true;
    }
    
    // Check server build size
    const serverSize = getDirectorySize(serverDir);
    info(`Server build size: ${formatBytes(serverSize)}`);
  }

  return !hasErrors;
}

function getDirectorySize(dirPath) {
  let totalSize = 0;
  
  try {
    const files = readdirSync(dirPath);
    
    for (const file of files) {
      const filePath = join(dirPath, file);
      const stats = statSync(filePath);
      
      if (stats.isDirectory()) {
        totalSize += getDirectorySize(filePath);
      } else {
        totalSize += stats.size;
      }
    }
  } catch (err) {
    warning(`Could not calculate size for ${dirPath}: ${err.message}`);
  }
  
  return totalSize;
}

function checkPackageJson() {
  info('📦 Checking package.json configuration...');
  
  const packageJsonPath = join(ROOT_DIR, 'package.json');
  
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
    
    // Check Node.js version constraint
    if (packageJson.engines?.node) {
      success(`✓ Node.js version constraint: ${packageJson.engines.node}`);
      
      // Check if it's compatible with Cloudflare Pages
      if (packageJson.engines.node.includes('18') || packageJson.engines.node.includes('20')) {
        success('✓ Node.js version is compatible with Cloudflare Pages');
      } else {
        warning('⚠ Node.js version might not be optimal for Cloudflare Pages');
      }
    } else {
      warning('⚠ No Node.js version constraint specified');
    }
    
    // Check for required scripts
    const requiredScripts = ['build', 'deploy'];
    for (const script of requiredScripts) {
      if (packageJson.scripts?.[script]) {
        success(`✓ Script '${script}' is defined`);
      } else {
        error(`✗ Script '${script}' is missing`);
      }
    }
    
    return true;
  } catch (err) {
    error(`Could not read package.json: ${err.message}`);
    return false;
  }
}

function checkWranglerConfig() {
  info('⚙️ Checking wrangler.toml configuration...');
  
  const wranglerPath = join(ROOT_DIR, 'wrangler.toml');
  
  if (!existsSync(wranglerPath)) {
    error('wrangler.toml not found');
    return false;
  }
  
  try {
    const wranglerContent = readFileSync(wranglerPath, 'utf-8');
    
    // Basic checks
    if (wranglerContent.includes('pages_build_output_dir')) {
      success('✓ Build output directory is configured');
    } else {
      warning('⚠ Build output directory not explicitly configured');
    }
    
    if (wranglerContent.includes('nodejs_compat')) {
      success('✓ Node.js compatibility is enabled');
    } else {
      warning('⚠ Node.js compatibility is not enabled');
    }
    
    if (wranglerContent.includes('compatibility_date')) {
      success('✓ Compatibility date is specified');
    } else {
      warning('⚠ Compatibility date not specified');
    }
    
    return true;
  } catch (err) {
    error(`Could not read wrangler.toml: ${err.message}`);
    return false;
  }
}

function checkFunctionsFile() {
  info('🔧 Checking functions file...');
  
  const functionsPath = join(ROOT_DIR, 'functions', '[[path]].ts');
  
  if (!existsSync(functionsPath)) {
    error('Functions file not found at functions/[[path]].ts');
    return false;
  }
  
  try {
    const functionsContent = readFileSync(functionsPath, 'utf-8');
    
    if (functionsContent.includes('createPagesFunctionHandler')) {
      success('✓ Remix Cloudflare Pages handler is configured');
    } else {
      error('✗ Remix Cloudflare Pages handler not found');
      return false;
    }
    
    if (functionsContent.includes('try') && functionsContent.includes('catch')) {
      success('✓ Error handling is implemented');
    } else {
      warning('⚠ No error handling found in functions file');
    }
    
    return true;
  } catch (err) {
    error(`Could not read functions file: ${err.message}`);
    return false;
  }
}

function main() {
  console.log('🏥 Exxede.diy Build Health Check\n');
  
  const checks = [
    { name: 'Package.json Configuration', fn: checkPackageJson },
    { name: 'Wrangler Configuration', fn: checkWranglerConfig },
    { name: 'Functions File', fn: checkFunctionsFile },
    { name: 'Build Output', fn: checkBuildOutput },
  ];
  
  let allPassed = true;
  
  for (const check of checks) {
    console.log(`\n--- ${check.name} ---`);
    const passed = check.fn();
    if (!passed) {
      allPassed = false;
    }
  }
  
  console.log('\n--- Summary ---');
  
  if (allPassed) {
    success('🎉 All health checks passed! Your build is ready for deployment.');
    process.exit(0);
  } else {
    error('❌ Some health checks failed. Please fix the issues before deploying.');
    process.exit(1);
  }
}

main();
#!/bin/bash

# Exxede.diy Cloudflare Pages Deployment Script
# This script ensures a reliable deployment to Cloudflare Pages

set -e # Exit on any error

echo "🚀 Starting Exxede.diy deployment to Cloudflare Pages..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
print_status "Checking prerequisites..."

# Check Node.js version
NODE_VERSION=$(node --version)
print_status "Node.js version: $NODE_VERSION"

# Check if we're using the right Node version for CF Pages
if [[ $NODE_VERSION =~ ^v(18|20) ]]; then
    print_success "Node.js version is compatible with Cloudflare Pages"
else
    print_warning "Node.js version may not be optimal for Cloudflare Pages. Recommended: v18.x or v20.x"
fi

# Check pnpm
if command -v pnpm &> /dev/null; then
    PNPM_VERSION=$(pnpm --version)
    print_status "pnpm version: $PNPM_VERSION"
else
    print_error "pnpm not found. Please install pnpm: npm install -g pnpm"
    exit 1
fi

# Check wrangler (via npx)
if npx wrangler --version &> /dev/null; then
    WRANGLER_VERSION=$(npx wrangler --version)
    print_status "Wrangler version: $WRANGLER_VERSION"
else
    print_error "Wrangler not found. Please install wrangler: npm install wrangler"
    exit 1
fi

# Check if we're in the right directory
if [ ! -f "package.json" ] || [ ! -f "wrangler.toml" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

# Clean previous builds
print_status "Cleaning previous builds..."
rm -rf build/ dist/ .wrangler/

# Install dependencies
print_status "Installing dependencies..."
pnpm install --frozen-lockfile

# Run linting and type checking
print_status "Running code quality checks..."
if npm run lint; then
    print_success "Linting passed"
else
    print_warning "Linting failed, but continuing..."
fi

if npm run typecheck; then
    print_success "Type checking passed"
else
    print_error "Type checking failed. Please fix TypeScript errors before deploying."
    exit 1
fi

# Build the application
print_status "Building application for production..."
export NODE_ENV=production
export NODE_OPTIONS="--max-old-space-size=4096"

if npm run build:prod; then
    print_success "Build completed successfully"
else
    print_error "Build failed. Please check the build logs."
    exit 1
fi

# Verify build output
print_status "Verifying build output..."
if [ ! -d "build/client" ]; then
    print_error "Build output directory 'build/client' not found"
    exit 1
fi

if [ ! -d "build/server" ]; then
    print_error "Build output directory 'build/server' not found"
    exit 1
fi

BUILD_SIZE=$(du -sh build/ | cut -f1)
print_status "Build size: $BUILD_SIZE"

# Check if build size is reasonable (less than 50MB)
BUILD_SIZE_BYTES=$(du -s build/ | cut -f1)
if [ $BUILD_SIZE_BYTES -gt 51200 ]; then # 50MB in KB
    print_warning "Build size is quite large ($BUILD_SIZE). This might cause deployment issues."
fi

# Deploy to Cloudflare Pages
print_status "Deploying to Cloudflare Pages..."

# Set deployment environment
DEPLOYMENT_ENV=${1:-production}

if [ "$DEPLOYMENT_ENV" = "preview" ]; then
    print_status "Deploying to preview environment..."
    if npx wrangler pages deploy build/client --project-name=exxede-preview --no-bundle; then
        print_success "Preview deployment completed successfully!"
    else
        print_error "Preview deployment failed"
        exit 1
    fi
else
    print_status "Deploying to production environment..."
    if npx wrangler pages deploy build/client --no-bundle; then
        print_success "Production deployment completed successfully!"
    else
        print_error "Production deployment failed"
        exit 1
    fi
fi

# Post-deployment verification
print_status "Running post-deployment checks..."

# Get the deployment URL from wrangler (this is a placeholder - actual implementation would vary)
DEPLOYMENT_URL="https://exxede.pages.dev"

print_status "Waiting for deployment to be available..."
sleep 10

# Check if the deployment is accessible
if curl -f -s -I "$DEPLOYMENT_URL" > /dev/null; then
    print_success "Deployment is accessible at $DEPLOYMENT_URL"
else
    print_warning "Deployment URL is not immediately accessible. This is normal and may take a few minutes."
fi

print_success "🎉 Deployment completed successfully!"
print_status "Your application should be available at: $DEPLOYMENT_URL"
print_status "Note: It may take a few minutes for the deployment to be fully available worldwide."

# Cleanup
print_status "Cleaning up temporary files..."
unset NODE_ENV
unset NODE_OPTIONS

echo ""
print_success "✅ Deployment script completed successfully!"
echo ""
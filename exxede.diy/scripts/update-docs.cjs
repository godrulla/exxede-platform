#!/usr/bin/env node

/**
 * Automated Documentation Update System for Exxede.diy
 * Generates and updates documentation based on code changes
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class DocumentationUpdater {
  constructor() {
    this.rootPath = path.resolve(__dirname, '..');
    this.docsPath = path.join(this.rootPath, 'docs');
    this.changelogPath = path.join(this.rootPath, 'CHANGELOG-EXXEDE.md');
    this.packagePath = path.join(this.rootPath, 'package.json');
  }

  /**
   * Update version in changelog
   */
  updateVersion() {
    const packageJson = JSON.parse(fs.readFileSync(this.packagePath, 'utf8'));
    const currentVersion = packageJson.version;
    const date = new Date().toISOString().split('T')[0];
    
    console.log(`📦 Updating version to ${currentVersion} (${date})`);
    
    // Read current changelog
    let changelog = fs.readFileSync(this.changelogPath, 'utf8');
    
    // Replace [Unreleased] with current version
    changelog = changelog.replace(
      /## \[Unreleased\]/,
      `## [Unreleased]\n\n### Added\n- Documentation updates\n- System improvements\n\n---\n\n## [${currentVersion}] - ${date}`
    );
    
    fs.writeFileSync(this.changelogPath, changelog);
    console.log('✅ Changelog updated');
  }

  /**
   * Generate component documentation
   */
  generateComponentDocs() {
    console.log('📚 Generating component documentation...');
    
    const componentsPath = path.join(this.rootPath, 'app/components');
    const outputPath = path.join(this.docsPath, 'docs/components.md');
    
    let componentDocs = `# Componentes / Components

## Español
Esta sección documenta todos los componentes disponibles en Exxede.diy.

## English
This section documents all available components in Exxede.diy.

---

`;

    // Scan for components
    const scanComponents = (dir, prefix = '') => {
      const items = fs.readdirSync(dir);
      
      items.forEach(item => {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        
        if (stat.isDirectory()) {
          // Check if it's a component directory (contains index.tsx or ComponentName.tsx)
          const hasComponent = fs.readdirSync(itemPath).some(file => 
            file.endsWith('.tsx') && !file.includes('.test.') && !file.includes('.stories.')
          );
          
          if (hasComponent) {
            const componentName = prefix + item;
            componentDocs += `## ${componentName}\n\n`;
            componentDocs += `**Ubicación / Location**: \`app/components/${componentName.replace(/\./g, '/')}\`\n\n`;
            
            // Try to extract component description from file
            try {
              const files = fs.readdirSync(itemPath);
              const mainFile = files.find(f => f.endsWith('.tsx') && !f.includes('.test.'));
              if (mainFile) {
                const content = fs.readFileSync(path.join(itemPath, mainFile), 'utf8');
                const commentMatch = content.match(/\/\*\*([\s\S]*?)\*\//);
                if (commentMatch) {
                  componentDocs += `**Descripción**: ${commentMatch[1].trim()}\n\n`;
                }
              }
            } catch (e) {
              // Silent fail
            }
            
            componentDocs += '---\n\n';
          } else {
            // Recursively scan subdirectories
            scanComponents(itemPath, prefix + item + '.');
          }
        }
      });
    };
    
    scanComponents(componentsPath);
    
    fs.writeFileSync(outputPath, componentDocs);
    console.log('✅ Component documentation generated');
  }

  /**
   * Generate API documentation
   */
  generateApiDocs() {
    console.log('🔌 Generating API documentation...');
    
    const routesPath = path.join(this.rootPath, 'app/routes');
    const outputPath = path.join(this.docsPath, 'docs/api.md');
    
    let apiDocs = `# API Documentation

## Español
Documentación de todas las rutas y endpoints de la API de Exxede.diy.

## English
Documentation for all API routes and endpoints in Exxede.diy.

---

`;

    // Scan for API routes
    const scanRoutes = (dir) => {
      const items = fs.readdirSync(dir);
      
      items.forEach(item => {
        if (item.startsWith('api.') && item.endsWith('.ts')) {
          const routeName = item.replace('api.', '').replace('.ts', '');
          const routePath = path.join(dir, item);
          const content = fs.readFileSync(routePath, 'utf8');
          
          apiDocs += `## /${routeName.replace(/\./g, '/')}\n\n`;
          
          // Extract HTTP methods
          const methods = [];
          if (content.includes('export async function GET')) methods.push('GET');
          if (content.includes('export async function POST')) methods.push('POST');
          if (content.includes('export async function PUT')) methods.push('PUT');
          if (content.includes('export async function DELETE')) methods.push('DELETE');
          
          apiDocs += `**Métodos / Methods**: ${methods.join(', ')}\n\n`;
          
          // Try to extract description
          const commentMatch = content.match(/\/\*\*([\s\S]*?)\*\//);
          if (commentMatch) {
            apiDocs += `**Descripción**: ${commentMatch[1].trim()}\n\n`;
          }
          
          apiDocs += '---\n\n';
        }
      });
    };
    
    scanRoutes(routesPath);
    
    fs.writeFileSync(outputPath, apiDocs);
    console.log('✅ API documentation generated');
  }

  /**
   * Update package.json scripts documentation
   */
  updateScriptsDocs() {
    console.log('📝 Updating scripts documentation...');
    
    const packageJson = JSON.parse(fs.readFileSync(this.packagePath, 'utf8'));
    const scripts = packageJson.scripts || {};
    
    const scriptsPath = path.join(this.docsPath, 'docs/scripts.md');
    
    let scriptsDocs = `# Scripts de Desarrollo / Development Scripts

## Español
Lista completa de todos los scripts NPM disponibles en Exxede.diy.

## English
Complete list of all available NPM scripts in Exxede.diy.

---

`;

    Object.entries(scripts).forEach(([name, command]) => {
      scriptsDocs += `## \`npm run ${name}\`\n\n`;
      scriptsDocs += `**Comando / Command**: \`${command}\`\n\n`;
      
      // Add descriptions for common scripts
      const descriptions = {
        'dev': {
          es: 'Inicia el servidor de desarrollo',
          en: 'Starts the development server'
        },
        'build': {
          es: 'Construye la aplicación para producción',
          en: 'Builds the application for production'
        },
        'start': {
          es: 'Inicia el servidor de producción',
          en: 'Starts the production server'
        },
        'test': {
          es: 'Ejecuta las pruebas',
          en: 'Runs the test suite'
        },
        'lint': {
          es: 'Ejecuta ESLint para análisis de código',
          en: 'Runs ESLint for code analysis'
        },
        'typecheck': {
          es: 'Ejecuta verificación de tipos TypeScript',
          en: 'Runs TypeScript type checking'
        }
      };
      
      if (descriptions[name]) {
        scriptsDocs += `**Español**: ${descriptions[name].es}\n\n`;
        scriptsDocs += `**English**: ${descriptions[name].en}\n\n`;
      }
      
      scriptsDocs += '---\n\n';
    });
    
    fs.writeFileSync(scriptsPath, scriptsDocs);
    console.log('✅ Scripts documentation updated');
  }

  /**
   * Generate changelog summary
   */
  generateChangelogSummary() {
    console.log('📊 Generating changelog summary...');
    
    try {
      // Get git log for recent changes
      const gitLog = execSync('git log --oneline -10', { encoding: 'utf8' });
      const commits = gitLog.split('\n').filter(line => line.trim());
      
      const summaryPath = path.join(this.docsPath, 'docs/recent-changes.md');
      
      let summary = `# Cambios Recientes / Recent Changes

## Español
Resumen de los cambios más recientes en Exxede.diy.

## English
Summary of the most recent changes in Exxede.diy.

---

## Últimos Commits / Latest Commits

`;

      commits.forEach(commit => {
        const [hash, ...messageParts] = commit.split(' ');
        const message = messageParts.join(' ');
        summary += `- \`${hash}\`: ${message}\n`;
      });
      
      summary += `\n---\n\n*Actualizado automáticamente el ${new Date().toLocaleDateString('es-ES')} / Automatically updated on ${new Date().toLocaleDateString('en-US')}*\n`;
      
      fs.writeFileSync(summaryPath, summary);
      console.log('✅ Changelog summary generated');
    } catch (error) {
      console.warn('⚠️ Could not generate git changelog:', error.message);
    }
  }

  /**
   * Main execution function
   */
  async run() {
    console.log('🚀 Starting documentation update...\n');
    
    try {
      // Ensure docs directory exists
      if (!fs.existsSync(this.docsPath)) {
        fs.mkdirSync(this.docsPath, { recursive: true });
      }
      if (!fs.existsSync(path.join(this.docsPath, 'docs'))) {
        fs.mkdirSync(path.join(this.docsPath, 'docs'), { recursive: true });
      }
      
      // Run all update tasks
      this.updateVersion();
      this.generateComponentDocs();
      this.generateApiDocs();
      this.updateScriptsDocs();
      this.generateChangelogSummary();
      this.copyConsolidatedDocs();
      
      console.log('\n✅ Documentation update completed successfully!');
      console.log('📚 Updated files:');
      console.log('  - CHANGELOG-EXXEDE.md');
      console.log('  - docs/docs/components.md');
      console.log('  - docs/docs/api.md');
      console.log('  - docs/docs/scripts.md');
      console.log('  - docs/docs/recent-changes.md');
      console.log('  - docs/docs/ARCHITECTURE.md');
      console.log('  - docs/docs/PRODUCT_REQUIREMENTS.md');
      console.log('  - docs/docs/ROADMAP.md');
      console.log('  - docs/docs/DEVELOPMENT_STORIES.md');
      
    } catch (error) {
      console.error('❌ Documentation update failed:', error);
      process.exit(1);
    }
  }

  /**
   * Copy consolidated docs
   */
  copyConsolidatedDocs() {
    console.log('📂 Copying consolidated documentation...');
    
    const consolidatedPath = path.join(this.rootPath, 'docs-consolidated');
    const outputPath = path.join(this.docsPath, 'docs');
    
    const filesToCopy = [
      'ARCHITECTURE.md',
      'PRODUCT_REQUIREMENTS.md',
      'ROADMAP.md',
      'DEVELOPMENT_STORIES.md'
    ];

    filesToCopy.forEach(file => {
      const sourcePath = path.join(consolidatedPath, file);
      const destPath = path.join(outputPath, file);
      if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, destPath);
        console.log(`  - Copied ${file}`);
      }
    });

    console.log('✅ Consolidated documentation copied');
  }
}

// Run if called directly
if (require.main === module) {
  const updater = new DocumentationUpdater();
  updater.run();
}

module.exports = DocumentationUpdater;
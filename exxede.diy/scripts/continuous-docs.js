#!/usr/bin/env node

/**
 * Continuous Documentation System for Exxede.diy
 * Monitors code changes and maintains up-to-date documentation
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const chokidar = require('chokidar');

class ContinuousDocumentation {
  constructor() {
    this.rootPath = path.resolve(__dirname, '..');
    this.docsPath = path.join(this.rootPath, 'docs');
    this.watchPaths = [
      'app/components/**/*.tsx',
      'app/routes/**/*.ts',
      'app/lib/**/*.ts',
      'package.json',
      'CHANGELOG-EXXEDE.md'
    ];
    this.updateQueue = new Set();
    this.updateTimer = null;
  }

  /**
   * Initialize file watching
   */
  initializeWatcher() {
    console.log('👀 Iniciando vigilancia de archivos / Starting file watching...');
    
    const watcher = chokidar.watch(this.watchPaths, {
      ignored: /node_modules|\.git/,
      persistent: true,
      ignoreInitial: true
    });

    watcher
      .on('change', (filePath) => this.onFileChange(filePath))
      .on('add', (filePath) => this.onFileAdd(filePath))
      .on('unlink', (filePath) => this.onFileRemove(filePath))
      .on('error', (error) => console.error('❌ Error de vigilancia / Watcher error:', error));

    console.log('✅ Vigilancia de archivos iniciada / File watching started');
    return watcher;
  }

  /**
   * Handle file changes
   */
  onFileChange(filePath) {
    console.log(`📝 Archivo modificado / File changed: ${filePath}`);
    this.queueUpdate(filePath);
  }

  /**
   * Handle file additions
   */
  onFileAdd(filePath) {
    console.log(`➕ Archivo agregado / File added: ${filePath}`);
    this.queueUpdate(filePath);
  }

  /**
   * Handle file removals
   */
  onFileRemove(filePath) {
    console.log(`➖ Archivo eliminado / File removed: ${filePath}`);
    this.queueUpdate(filePath);
  }

  /**
   * Queue documentation updates
   */
  queueUpdate(filePath) {
    this.updateQueue.add(filePath);
    
    // Debounce updates to avoid excessive rebuilds
    if (this.updateTimer) {
      clearTimeout(this.updateTimer);
    }
    
    this.updateTimer = setTimeout(() => {
      this.processUpdates();
    }, 2000); // Wait 2 seconds for additional changes
  }

  /**
   * Process queued updates
   */
  async processUpdates() {
    if (this.updateQueue.size === 0) return;
    
    console.log(`🔄 Procesando ${this.updateQueue.size} cambios / Processing ${this.updateQueue.size} changes...`);
    
    const changedFiles = Array.from(this.updateQueue);
    this.updateQueue.clear();
    
    // Determine which documentation needs updating
    const updates = {
      components: changedFiles.some(f => f.includes('components')),
      api: changedFiles.some(f => f.includes('routes/api')),
      scripts: changedFiles.some(f => f.includes('package.json')),
      changelog: changedFiles.some(f => f.includes('CHANGELOG'))
    };
    
    try {
      if (updates.components) {
        await this.updateComponentDocs();
      }
      
      if (updates.api) {
        await this.updateApiDocs();
      }
      
      if (updates.scripts) {
        await this.updateScriptsDocs();
      }
      
      if (updates.changelog) {
        await this.updateChangelogDocs();
      }
      
      // Always update the overview
      await this.updateOverviewDocs();
      
      console.log('✅ Documentación actualizada / Documentation updated');
      
    } catch (error) {
      console.error('❌ Error actualizando documentación / Error updating documentation:', error);
    }
  }

  /**
   * Update component documentation
   */
  async updateComponentDocs() {
    console.log('📚 Actualizando docs de componentes / Updating component docs...');
    
    const DocumentationUpdater = require('./update-docs.js');
    const updater = new DocumentationUpdater();
    updater.generateComponentDocs();
  }

  /**
   * Update API documentation
   */
  async updateApiDocs() {
    console.log('🔌 Actualizando docs de API / Updating API docs...');
    
    const DocumentationUpdater = require('./update-docs.js');
    const updater = new DocumentationUpdater();
    updater.generateApiDocs();
  }

  /**
   * Update scripts documentation
   */
  async updateScriptsDocs() {
    console.log('📝 Actualizando docs de scripts / Updating scripts docs...');
    
    const DocumentationUpdater = require('./update-docs.js');
    const updater = new DocumentationUpdater();
    updater.updateScriptsDocs();
  }

  /**
   * Update changelog documentation
   */
  async updateChangelogDocs() {
    console.log('📊 Actualizando changelog / Updating changelog...');
    
    const DocumentationUpdater = require('./update-docs.js');
    const updater = new DocumentationUpdater();
    updater.generateChangelogSummary();
  }

  /**
   * Update overview documentation
   */
  async updateOverviewDocs() {
    const overviewPath = path.join(this.docsPath, 'docs/overview.md');
    const packagePath = path.join(this.rootPath, 'package.json');
    
    if (!fs.existsSync(packagePath)) return;
    
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const stats = await this.generateProjectStats();
    
    const overview = `# Resumen del Proyecto / Project Overview

## Español

### Exxede.diy v${packageJson.version}
Exxede.diy es la primera plataforma de desarrollo web impulsada por IA diseñada específicamente para desarrolladores hispanoamericanos.

### Estadísticas del Proyecto
- **Versión actual**: ${packageJson.version}
- **Componentes**: ${stats.components} componentes React
- **Rutas API**: ${stats.apiRoutes} endpoints
- **Scripts NPM**: ${stats.scripts} scripts disponibles
- **Última actualización**: ${new Date().toLocaleDateString('es-ES')}

### Características Principales
- 🌍 **Interfaz en Español**: Optimizada para desarrolladores hispanoamericanos
- 🤖 **Múltiples proveedores IA**: OpenAI, Anthropic, Ollama, y más
- ⚡ **Desarrollo en tiempo real**: Vista previa instantánea
- 🖥️ **Aplicación de escritorio**: Exxede Studio
- 📱 **Diseño responsivo**: Compatible con todos los dispositivos

---

## English

### Exxede.diy v${packageJson.version}
Exxede.diy is the first AI-powered web development platform designed specifically for Spanish-speaking developers.

### Project Statistics
- **Current version**: ${packageJson.version}
- **Components**: ${stats.components} React components
- **API routes**: ${stats.apiRoutes} endpoints
- **NPM scripts**: ${stats.scripts} available scripts
- **Last updated**: ${new Date().toLocaleDateString('en-US')}

### Key Features
- 🌍 **Spanish Interface**: Optimized for Hispanic developers
- 🤖 **Multiple AI providers**: OpenAI, Anthropic, Ollama, and more
- ⚡ **Real-time development**: Instant preview
- 🖥️ **Desktop application**: Exxede Studio
- 📱 **Responsive design**: Compatible with all devices

---

*Documentación generada automáticamente / Documentation automatically generated*
`;

    fs.writeFileSync(overviewPath, overview);
  }

  /**
   * Generate project statistics
   */
  async generateProjectStats() {
    const stats = {
      components: 0,
      apiRoutes: 0,
      scripts: 0
    };

    try {
      // Count components
      const componentsPath = path.join(this.rootPath, 'app/components');
      if (fs.existsSync(componentsPath)) {
        const countComponents = (dir) => {
          const items = fs.readdirSync(dir);
          items.forEach(item => {
            const itemPath = path.join(dir, item);
            if (fs.statSync(itemPath).isDirectory()) {
              const hasComponent = fs.readdirSync(itemPath).some(file => 
                file.endsWith('.tsx') && !file.includes('.test.')
              );
              if (hasComponent) stats.components++;
              else countComponents(itemPath);
            }
          });
        };
        countComponents(componentsPath);
      }

      // Count API routes
      const routesPath = path.join(this.rootPath, 'app/routes');
      if (fs.existsSync(routesPath)) {
        const apiFiles = fs.readdirSync(routesPath).filter(f => f.startsWith('api.'));
        stats.apiRoutes = apiFiles.length;
      }

      // Count scripts
      const packagePath = path.join(this.rootPath, 'package.json');
      if (fs.existsSync(packagePath)) {
        const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
        stats.scripts = Object.keys(packageJson.scripts || {}).length;
      }

    } catch (error) {
      console.warn('⚠️ Error generando estadísticas / Error generating stats:', error.message);
    }

    return stats;
  }

  /**
   * Start the continuous documentation system
   */
  async start() {
    console.log('🚀 Iniciando sistema de documentación continua / Starting continuous documentation system...\n');
    
    try {
      // Ensure docs directory exists
      if (!fs.existsSync(this.docsPath)) {
        fs.mkdirSync(this.docsPath, { recursive: true });
      }

      // Initial documentation update
      console.log('📝 Actualización inicial / Initial update...');
      const DocumentationUpdater = require('./update-docs.js');
      const updater = new DocumentationUpdater();
      await updater.run();

      // Start file watching
      const watcher = this.initializeWatcher();
      
      console.log('\n✅ Sistema de documentación continua iniciado / Continuous documentation system started');
      console.log('📁 Vigilando archivos en / Watching files in:');
      this.watchPaths.forEach(p => console.log(`   - ${p}`));
      
      console.log('\n🔄 El sistema actualizará automáticamente la documentación cuando detecte cambios');
      console.log('🔄 The system will automatically update documentation when changes are detected');
      console.log('\n💡 Presiona Ctrl+C para detener / Press Ctrl+C to stop');

      // Keep the process running
      process.on('SIGINT', () => {
        console.log('\n🛑 Deteniendo sistema / Stopping system...');
        watcher.close();
        process.exit(0);
      });

    } catch (error) {
      console.error('❌ Error iniciando sistema / Error starting system:', error);
      process.exit(1);
    }
  }
}

// Run if called directly
if (require.main === module) {
  const continuousDocs = new ContinuousDocumentation();
  continuousDocs.start();
}

module.exports = ContinuousDocumentation;
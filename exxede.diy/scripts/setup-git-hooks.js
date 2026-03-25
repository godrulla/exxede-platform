#!/usr/bin/env node

/**
 * Git Hooks Setup for Exxede.diy
 * Automatically tracks changes and updates documentation
 */

const fs = require('fs');
const path = require('path');

class GitHooksSetup {
  constructor() {
    this.rootPath = path.resolve(__dirname, '..');
    this.hooksPath = path.join(this.rootPath, '.git', 'hooks');
    this.scriptsPath = path.join(this.rootPath, 'scripts');
  }

  /**
   * Create pre-commit hook
   */
  createPreCommitHook() {
    const hookContent = `#!/bin/sh
# Exxede.diy Pre-commit Hook
# Auto-update documentation before commits

echo "🔄 Actualizando documentación / Updating documentation..."

# Run documentation update
node scripts/update-docs.js

# Add updated documentation to staging
git add docs/ CHANGELOG-EXXEDE.md

echo "✅ Documentación actualizada / Documentation updated"
`;

    const hookPath = path.join(this.hooksPath, 'pre-commit');
    fs.writeFileSync(hookPath, hookContent);
    fs.chmodSync(hookPath, '755');
    
    console.log('✅ Pre-commit hook created');
  }

  /**
   * Create post-commit hook
   */
  createPostCommitHook() {
    const hookContent = `#!/bin/sh
# Exxede.diy Post-commit Hook
# Track changes after commits

echo "📊 Registrando cambios / Tracking changes..."

# Update changelog with latest commit
COMMIT_MSG=$(git log -1 --pretty=%B)
COMMIT_HASH=$(git log -1 --pretty=%H | cut -c1-7)
DATE=$(date '+%Y-%m-%d')

# Append to changelog if it's a significant change
if [[ "$COMMIT_MSG" == *"feat:"* ]] || [[ "$COMMIT_MSG" == *"fix:"* ]] || [[ "$COMMIT_MSG" == *"docs:"* ]]; then
  echo "- [$COMMIT_HASH] $COMMIT_MSG ($DATE)" >> RECENT_CHANGES.log
fi

echo "✅ Cambios registrados / Changes tracked"
`;

    const hookPath = path.join(this.hooksPath, 'post-commit');
    fs.writeFileSync(hookPath, hookContent);
    fs.chmodSync(hookPath, '755');
    
    console.log('✅ Post-commit hook created');
  }

  /**
   * Create commit message template
   */
  createCommitTemplate() {
    const templateContent = `# Exxede.diy - Plantilla de Commit / Commit Template
#
# Tipos de commit / Commit types:
#   feat:     Nueva característica / New feature
#   fix:      Corrección de bug / Bug fix
#   docs:     Cambios en documentación / Documentation changes
#   style:    Cambios de formato / Formatting changes
#   refactor: Refactorización de código / Code refactoring
#   test:     Agregar o modificar pruebas / Add or modify tests
#   chore:    Tareas de mantenimiento / Maintenance tasks
#
# Formato / Format:
# tipo(ámbito): descripción breve
#
# Descripción más detallada (opcional)
#
# 🤖 Generated with [Claude Code](https://claude.ai/code)
#
# Co-Authored-By: Claude <noreply@anthropic.com>
`;

    const templatePath = path.join(this.rootPath, '.gitmessage');
    fs.writeFileSync(templatePath, templateContent);
    
    console.log('✅ Commit template created');
  }

  /**
   * Update package.json with documentation scripts
   */
  updatePackageJson() {
    const packagePath = path.join(this.rootPath, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Add documentation scripts
    packageJson.scripts = {
      ...packageJson.scripts,
      'docs:update': 'node scripts/update-docs.js',
      'docs:setup-hooks': 'node scripts/setup-git-hooks.js',
      'docs:dev': 'cd docs && mkdocs serve',
      'docs:build': 'cd docs && mkdocs build'
    };
    
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2));
    console.log('✅ Package.json updated with documentation scripts');
  }

  /**
   * Main setup function
   */
  run() {
    console.log('🔧 Configurando hooks de Git / Setting up Git hooks...\n');
    
    try {
      // Check if .git directory exists
      if (!fs.existsSync(this.hooksPath)) {
        console.error('❌ No se encontró el directorio .git / .git directory not found');
        console.error('   Asegúrate de ejecutar esto en un repositorio Git / Make sure to run this in a Git repository');
        process.exit(1);
      }
      
      // Create hooks
      this.createPreCommitHook();
      this.createPostCommitHook();
      this.createCommitTemplate();
      this.updatePackageJson();
      
      console.log('\n✅ ¡Configuración completada! / Setup completed!');
      console.log('\n📋 Scripts disponibles / Available scripts:');
      console.log('   npm run docs:update    - Actualizar documentación / Update documentation');
      console.log('   npm run docs:dev       - Servidor de desarrollo de docs / Docs development server');
      console.log('   npm run docs:build     - Construir documentación / Build documentation');
      
      console.log('\n🎯 Los hooks de Git están activos / Git hooks are active:');
      console.log('   - Pre-commit: Actualiza documentación automáticamente');
      console.log('   - Pre-commit: Automatically updates documentation');
      console.log('   - Post-commit: Registra cambios significativos');
      console.log('   - Post-commit: Tracks significant changes');
      
    } catch (error) {
      console.error('❌ Error durante la configuración / Error during setup:', error);
      process.exit(1);
    }
  }
}

// Run if called directly
if (require.main === module) {
  const setup = new GitHooksSetup();
  setup.run();
}

module.exports = GitHooksSetup;
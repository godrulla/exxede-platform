#!/usr/bin/env python3
"""
/init Slash Command Integration for Context Engineering MCP

This script creates a seamless /init command integration that automatically
starts the Context Engineering MCP and loads project-specific context.
"""

import os
import sys
import json
import subprocess
import time
from pathlib import Path
from typing import Dict, Any, Optional

class InitCommandHandler:
    """Handles /init slash command integration"""
    
    def __init__(self):
        self.home_dir = Path.home()
        self.context_dir = self.home_dir / '.context_engineering'
        self.context_dir.mkdir(exist_ok=True)
        
    def create_init_integration(self):
        """Create the /init command integration files"""
        
        # 1. Create the main /init handler
        self._create_init_handler()
        
        # 2. Create Claude Desktop slash command configuration
        self._setup_claude_slash_commands()
        
        # 3. Create project auto-detection
        self._create_project_detector()
        
        # 4. Create context loading automation
        self._create_context_loader()
        
        print("✅ /init command integration created successfully!")
    
    def _create_init_handler(self):
        """Create the main /init command handler"""
        init_script = self.home_dir / '.local' / 'bin' / 'context_init.py'
        
        script_content = '''#!/usr/bin/env python3
"""
Context Engineering MCP /init Command Handler
"""

import os
import sys
import json
import subprocess
import time
import yaml
from pathlib import Path
from datetime import datetime

def detect_project_type(path: Path) -> str:
    """Detect the type of project based on files present"""
    
    if (path / 'package.json').exists():
        return 'node_js'
    elif (path / 'pyproject.toml').exists() or (path / 'requirements.txt').exists():
        return 'python'
    elif (path / 'Cargo.toml').exists():
        return 'rust'
    elif (path / 'go.mod').exists():
        return 'go'
    elif (path / 'pom.xml').exists() or (path / 'build.gradle').exists():
        return 'java'
    elif (path / '.git').exists():
        return 'git_repo'
    else:
        return 'general'

def analyze_project_structure(path: Path) -> Dict[str, Any]:
    """Analyze project structure and gather context"""
    
    analysis = {
        'path': str(path),
        'name': path.name,
        'type': detect_project_type(path),
        'files': [],
        'tech_stack': [],
        'structure': {}
    }
    
    # Analyze key files
    key_files = [
        'README.md', 'package.json', 'pyproject.toml', 'requirements.txt',
        'Cargo.toml', 'go.mod', '.gitignore', 'tsconfig.json',
        'webpack.config.js', 'vite.config.js', 'next.config.js'
    ]
    
    for file_name in key_files:
        file_path = path / file_name
        if file_path.exists():
            analysis['files'].append(file_name)
            
            # Extract tech stack information
            if file_name == 'package.json':
                try:
                    with open(file_path, 'r') as f:
                        pkg = json.load(f)
                        deps = list(pkg.get('dependencies', {}).keys())
                        dev_deps = list(pkg.get('devDependencies', {}).keys())
                        analysis['tech_stack'].extend(deps + dev_deps)
                except:
                    pass
    
    # Analyze directory structure
    try:
        for item in path.iterdir():
            if item.is_dir() and not item.name.startswith('.'):
                analysis['structure'][item.name] = 'directory'
    except:
        pass
    
    return analysis

def create_project_context(analysis: Dict[str, Any]) -> Dict[str, Any]:
    """Create project context configuration based on analysis"""
    
    # Map project types to initial context
    context_templates = {
        'node_js': {
            'description': 'Node.js/JavaScript project',
            'common_patterns': ['React components', 'npm scripts', 'ES6 modules'],
            'protocols': ['feature_development', 'dependency_management', 'testing']
        },
        'python': {
            'description': 'Python project', 
            'common_patterns': ['Python modules', 'virtual environments', 'pip packages'],
            'protocols': ['feature_development', 'testing', 'documentation']
        },
        'rust': {
            'description': 'Rust project',
            'common_patterns': ['Cargo crates', 'ownership patterns', 'trait implementations'],
            'protocols': ['feature_development', 'performance_optimization', 'testing']
        },
        'general': {
            'description': 'General development project',
            'common_patterns': ['file organization', 'version control'],
            'protocols': ['feature_development', 'documentation']
        }
    }
    
    template = context_templates.get(analysis['type'], context_templates['general'])
    
    # Create context configuration
    context_config = {
        'project': {
            'name': analysis['name'],
            'type': analysis['type'],
            'path': analysis['path'],
            'description': template['description'],
            'analyzed_at': datetime.now().isoformat()
        },
        'field_parameters': {
            'decay_rate': 0.03,
            'attractor_threshold': 0.75,
            'project_specific': True
        },
        'initial_context': [
            {
                'content': f"This is a {template['description']} located at {analysis['path']}",
                'importance': 1.5,
                'tags': ['project_info', 'location']
            }
        ],
        'protocols': [
            {
                'name': protocol,
                'intent': f"Execute {protocol.replace('_', ' ')} for this project",
                'steps': ['analyze', 'plan', 'execute', 'verify']
            } for protocol in template['protocols']
        ]
    }
    
    # Add tech stack context
    if analysis['tech_stack']:
        major_deps = [dep for dep in analysis['tech_stack'] 
                     if dep in ['react', 'vue', 'angular', 'express', 'fastapi', 'django', 'flask']]
        if major_deps:
            context_config['initial_context'].append({
                'content': f"Project uses: {', '.join(major_deps)}",
                'importance': 1.3,
                'tags': ['tech_stack', 'dependencies']
            })
    
    # Add file structure context
    if analysis['files']:
        context_config['initial_context'].append({
            'content': f"Key project files: {', '.join(analysis['files'])}",
            'importance': 1.1,
            'tags': ['project_structure', 'files']
        })
    
    return context_config

def start_context_mcp(project_path: str = None) -> bool:
    """Start the Context Engineering MCP server"""
    
    try:
        startup_script = Path.home() / '.local' / 'bin' / 'claude_auto_startup.py'
        cmd = [sys.executable, str(startup_script), '--start-mcp']
        
        if project_path:
            cmd.extend(['--project-path', project_path])
        
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)
        return result.returncode == 0
        
    except Exception as e:
        print(f"Error starting MCP: {e}")
        return False

def save_project_context(config: Dict[str, Any], project_path: Path):
    """Save project context configuration"""
    
    config_file = project_path / '.context_project.yaml'
    
    try:
        with open(config_file, 'w') as f:
            yaml.dump(config, f, default_flow_style=False, sort_keys=False)
        
        print(f"📁 Project context saved to {config_file}")
        return True
        
    except Exception as e:
        print(f"Error saving project context: {e}")
        return False

def main():
    """Main /init command handler"""
    
    print("🧠 Context Engineering - Initializing...")
    print("=" * 50)
    
    # Get current working directory
    current_path = Path.cwd()
    print(f"📍 Current directory: {current_path}")
    
    # Analyze the current project
    print("🔍 Analyzing project structure...")
    analysis = analyze_project_structure(current_path)
    
    print(f"📊 Project Analysis:")
    print(f"   • Name: {analysis['name']}")
    print(f"   • Type: {analysis['type']}")
    print(f"   • Key files: {', '.join(analysis['files']) if analysis['files'] else 'None detected'}")
    
    # Create project context
    print("🏗️  Creating project context...")
    context_config = create_project_context(analysis)
    
    # Save project context (if not already exists)
    context_file = current_path / '.context_project.yaml'
    if not context_file.exists():
        save_project_context(context_config, current_path)
        print("✅ New project context created")
    else:
        print("📋 Existing project context found")
    
    # Start Context Engineering MCP
    print("🚀 Starting Context Engineering MCP...")
    if start_context_mcp(str(current_path)):
        print("✅ Context Engineering MCP started successfully")
        
        # Wait a moment for startup
        time.sleep(2)
        
        # Show field status
        print("\\n📊 Context Field Status:")
        try:
            status_cmd = [sys.executable, Path.home() / '.local' / 'bin' / 'claude_auto_startup.py', '--status']
            result = subprocess.run(status_cmd, capture_output=True, text=True)
            print(f"   • MCP Server: {'Running' if result.returncode == 0 else 'Stopped'}")
        except:
            print("   • MCP Server: Status unknown")
        
        print(f"   • Project Context: {'Loaded' if context_file.exists() else 'Default'}")
        print(f"   • Field Attractors: Forming based on project patterns")
        
        # Show available tools
        print("\\n🛠️  Available Context Tools:")
        tools = [
            "inject_context - Add new information to the context field",
            "retrieve_context - Get relevant context for your queries", 
            "optimize_context - Automatically optimize token usage",
            "create_protocol_shell - Create structured workflows",
            "measure_field_state - View field metrics and attractors"
        ]
        
        for tool in tools:
            print(f"   • {tool}")
        
        print("\\n🎯 Context Engineering Tips:")
        print("   • The system learns from your patterns and forms attractors")
        print("   • Important information persists across conversations")
        print("   • Token usage is automatically optimized")
        print("   • Project-specific context enhances relevance")
        
        print("\\n🚀 Ready for context-aware development assistance!")
        
    else:
        print("❌ Failed to start Context Engineering MCP")
        print("Try running the setup script first: ~/.local/bin/quick_start_script.sh")
        return False
    
    return True

if __name__ == "__main__":
    main()
'''
        
        with open(init_script, 'w') as f:
            f.write(script_content)
        
        init_script.chmod(0o755)
        print(f"✅ Created /init handler: {init_script}")
    
    def _setup_claude_slash_commands(self):
        """Setup Claude Desktop slash command configuration"""
        
        claude_config_dir = self.home_dir / 'Library' / 'Application Support' / 'Claude'
        claude_config_file = claude_config_dir / 'claude_desktop_config.json'
        
        try:
            claude_config_dir.mkdir(parents=True, exist_ok=True)
            
            # Read existing config
            config = {}
            if claude_config_file.exists():
                with open(claude_config_file, 'r') as f:
                    config = json.load(f)
            
            # Add slash commands configuration
            if 'slashCommands' not in config:
                config['slashCommands'] = {}
            
            # Add /init command
            config['slashCommands']['init'] = {
                'command': 'python3',
                'args': [str(self.home_dir / '.local' / 'bin' / 'context_init.py')],
                'description': 'Initialize Context Engineering MCP for current project',
                'workingDirectory': '${workspaceFolder}',
                'showOutput': True,
                'env': {
                    'CONTEXT_INIT_MODE': 'true'
                }
            }
            
            # Ensure MCP server configuration exists
            if 'mcpServers' not in config:
                config['mcpServers'] = {}
            
            config['mcpServers']['context-engineering'] = {
                'command': 'python3',
                'args': [str(self.home_dir / '.local' / 'bin' / 'context_engineering_mcp.py')],
                'env': {
                    'CONTEXT_CONFIG_PATH': str(self.home_dir / '.local' / 'bin' / 'context_config.yaml'),
                    'CONTEXT_AUTO_INIT': 'true'
                }
            }
            
            # Write updated config
            with open(claude_config_file, 'w') as f:
                json.dump(config, f, indent=2)
            
            print(f"✅ Claude Desktop slash commands configured")
            
        except Exception as e:
            print(f"❌ Failed to setup Claude slash commands: {e}")
    
    def _create_project_detector(self):
        """Create automatic project detection"""
        
        detector_script = self.context_dir / 'project_detector.py'
        
        detector_content = '''#!/usr/bin/env python3
"""
Automatic Project Detection for Context Engineering
"""

import os
import sys
from pathlib import Path

def detect_development_context():
    """Detect if current directory is a development project"""
    
    current_path = Path.cwd()
    
    # Development indicators
    dev_files = [
        'package.json', 'pyproject.toml', 'requirements.txt', 'Cargo.toml',
        'go.mod', 'pom.xml', 'build.gradle', 'Makefile', 'CMakeLists.txt',
        '.git', '.gitignore', 'README.md'
    ]
    
    # Check for development files
    dev_score = 0
    found_files = []
    
    for file_name in dev_files:
        file_path = current_path / file_name
        if file_path.exists():
            dev_score += 1
            found_files.append(file_name)
    
    # Directory indicators
    dev_dirs = ['src', 'lib', 'tests', 'test', '__pycache__', 'node_modules', '.git']
    
    for dir_name in dev_dirs:
        dir_path = current_path / dir_name
        if dir_path.exists() and dir_path.is_dir():
            dev_score += 0.5
            found_files.append(f"{dir_name}/")
    
    is_dev_project = dev_score >= 2
    
    return {
        'is_development_project': is_dev_project,
        'confidence_score': min(dev_score / 5.0, 1.0),
        'indicators_found': found_files,
        'path': str(current_path),
        'project_name': current_path.name
    }

if __name__ == "__main__":
    result = detect_development_context()
    print(f"Development Project: {result['is_development_project']}")
    print(f"Confidence: {result['confidence_score']:.2f}")
    print(f"Indicators: {', '.join(result['indicators_found'])}")
'''
        
        with open(detector_script, 'w') as f:
            f.write(detector_content)
        
        detector_script.chmod(0o755)
        print(f"✅ Created project detector: {detector_script}")
    
    def _create_context_loader(self):
        """Create automatic context loading"""
        
        loader_script = self.context_dir / 'context_loader.py'
        
        loader_content = '''#!/usr/bin/env python3
"""
Automatic Context Loading for Context Engineering MCP
"""

import asyncio
import yaml
import json
from pathlib import Path

async def load_directory_context(directory_path: str):
    """Load context for a specific directory"""
    
    path = Path(directory_path)
    context_file = path / '.context_project.yaml'
    
    context_data = {
        'directory': str(path),
        'has_project_config': context_file.exists(),
        'context_atoms': []
    }
    
    if context_file.exists():
        try:
            with open(context_file, 'r') as f:
                project_config = yaml.safe_load(f)
            
            # Extract context atoms from project config
            for atom_config in project_config.get('initial_context', []):
                context_data['context_atoms'].append({
                    'content': atom_config['content'],
                    'importance': atom_config.get('importance', 1.0),
                    'tags': atom_config.get('tags', [])
                })
        
        except Exception as e:
            print(f"Error loading project config: {e}")
    
    # Auto-generate context for common project types
    if (path / 'package.json').exists():
        try:
            with open(path / 'package.json', 'r') as f:
                pkg = json.load(f)
            
            context_data['context_atoms'].append({
                'content': f"Node.js project: {pkg.get('name', 'unnamed')} - {pkg.get('description', 'no description')}",
                'importance': 1.2,
                'tags': ['project_info', 'nodejs']
            })
        except:
            pass
    
    # Add README context if available
    readme_files = ['README.md', 'README.txt', 'README']
    for readme_name in readme_files:
        readme_path = path / readme_name
        if readme_path.exists():
            try:
                with open(readme_path, 'r', encoding='utf-8') as f:
                    readme_content = f.read()[:500]  # First 500 chars
                
                context_data['context_atoms'].append({
                    'content': f"README excerpt: {readme_content}",
                    'importance': 1.1,
                    'tags': ['documentation', 'project_info']
                })
                break
            except:
                pass
    
    return context_data

if __name__ == "__main__":
    import sys
    directory = sys.argv[1] if len(sys.argv) > 1 else '.'
    result = asyncio.run(load_directory_context(directory))
    print(json.dumps(result, indent=2))
'''
        
        with open(loader_script, 'w') as f:
            f.write(loader_content)
        
        loader_script.chmod(0o755)
        print(f"✅ Created context loader: {loader_script}")

def main():
    """Main setup function"""
    print("🧠 Setting up /init Slash Command Integration")
    print("=" * 50)
    
    handler = InitCommandHandler()
    handler.create_init_integration()
    
    print("\n🎉 Setup complete!")
    print("\nNext steps:")
    print("1. Restart Claude Desktop")
    print("2. Navigate to any project directory")
    print("3. Type '/init' in Claude to start Context Engineering MCP")
    print("4. The system will auto-detect your project and create appropriate context")
    
    print("\n📋 What /init does:")
    print("• Analyzes your current project structure")
    print("• Creates project-specific context configuration")
    print("• Starts the Context Engineering MCP server")
    print("• Loads relevant context into the neural field")
    print("• Shows available context tools and status")

if __name__ == "__main__":
    main()
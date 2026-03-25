# Context Engineering MCP - Development Integration Guide

This guide shows how to integrate the Context Engineering MCP server into various development environments and applications.

## Quick Start for Development

### 1. Global Installation

First, make the MCP server globally accessible:

```bash
# Create a global scripts directory
mkdir -p ~/.local/bin

# Copy the MCP server
cp context_engineering_mcp.py ~/.local/bin/
cp context_config.yaml ~/.local/bin/
cp requirements.txt ~/.local/bin/

# Make executable
chmod +x ~/.local/bin/context_engineering_mcp.py

# Add to PATH (add to ~/.zshrc or ~/.bashrc)
export PATH="$HOME/.local/bin:$PATH"
```

### 2. Environment Setup Script

Create a startup script for development sessions:

```bash
#!/bin/bash
# ~/.local/bin/start-context-mcp.sh

# Start the Context Engineering MCP server
echo "🧠 Starting Context Engineering MCP..."

# Set environment variables
export CONTEXT_MCP_PORT=8000
export CONTEXT_MCP_HOST=localhost
export CONTEXT_DB_PATH="$HOME/.context_engineering/context.db"

# Create data directory
mkdir -p "$HOME/.context_engineering"

# Start the server in background
python ~/.local/bin/context_engineering_mcp.py &
CONTEXT_MCP_PID=$!

echo "Context MCP started with PID: $CONTEXT_MCP_PID"
echo $CONTEXT_MCP_PID > "$HOME/.context_engineering/mcp.pid"

# Optional: Start with project-specific context
if [ -f ".context_project.yaml" ]; then
    echo "Loading project-specific context..."
    # Add project initialization logic here
fi
```

## Integration by Development Environment

### VS Code Integration

Create VS Code settings for automatic MCP startup:

**.vscode/settings.json**
```json
{
  "mcp.servers": {
    "context-engineering": {
      "command": "python",
      "args": ["~/.local/bin/context_engineering_mcp.py"],
      "env": {
        "CONTEXT_PROJECT_ROOT": "${workspaceFolder}",
        "CONTEXT_CONFIG_PATH": "${workspaceFolder}/.context_project.yaml"
      }
    }
  },
  "mcp.autoStart": ["context-engineering"]
}
```

**.vscode/tasks.json** (for manual start/stop)
```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Start Context MCP",
      "type": "shell",
      "command": "python",
      "args": ["~/.local/bin/context_engineering_mcp.py"],
      "group": "build",
      "background": true,
      "problemMatcher": []
    },
    {
      "label": "Stop Context MCP",
      "type": "shell",
      "command": "pkill",
      "args": ["-f", "context_engineering_mcp.py"],
      "group": "build"
    }
  ]
}
```

### JetBrains IDEs (IntelliJ, PyCharm, WebStorm)

**Create External Tool:**
1. Go to Settings → Tools → External Tools
2. Add new tool:
   - Name: "Start Context MCP"
   - Program: `python`
   - Arguments: `~/.local/bin/context_engineering_mcp.py`
   - Working Directory: `$ProjectFileDir$`

**Add to Startup Tasks:**
Create `.idea/startup.xml`:
```xml
<component name="StartupManager">
  <startup>
    <task>
      <option name="name" value="Start Context MCP" />
      <option name="program" value="python" />
      <option name="parameters" value="~/.local/bin/context_engineering_mcp.py" />
    </task>
  </startup>
</component>
```

### Vim/Neovim Integration

Add to your `init.vim` or `init.lua`:

```vim
" Start Context MCP on Vim startup
autocmd VimEnter * call StartContextMCP()

function! StartContextMCP()
  " Check if MCP is already running
  let mcp_running = system('pgrep -f context_engineering_mcp.py')
  if empty(mcp_running)
    " Start MCP server
    call system('python ~/.local/bin/context_engineering_mcp.py &')
    echo "Context Engineering MCP started"
  endif
endfunction

" Stop MCP on Vim exit
autocmd VimLeave * call system('pkill -f context_engineering_mcp.py')
```

### Terminal Integration

Add to your shell profile (`~/.zshrc`, `~/.bashrc`):

```bash
# Context Engineering MCP aliases
alias start-context="python ~/.local/bin/context_engineering_mcp.py &"
alias stop-context="pkill -f context_engineering_mcp.py"
alias context-status="pgrep -f context_engineering_mcp.py > /dev/null && echo 'Running' || echo 'Stopped'"

# Auto-start for development directories
function cd() {
  builtin cd "$@"
  
  # Check if this is a development directory
  if [[ -f ".context_project.yaml" || -f "package.json" || -f "Cargo.toml" || -f "pyproject.toml" ]]; then
    # Check if MCP is running
    if ! pgrep -f context_engineering_mcp.py > /dev/null; then
      echo "🧠 Starting Context Engineering MCP for development..."
      start-context
    fi
  fi
}
```

## Project-Specific Configuration

### Per-Project Setup

Create `.context_project.yaml` in each project:

```yaml
# Project-specific context configuration
project:
  name: "MyAwesomeApp"
  type: "web_application"
  tech_stack: ["React", "TypeScript", "Node.js"]
  
# Project-specific field parameters
field_parameters:
  decay_rate: 0.03  # Slower decay for longer projects
  attractor_threshold: 0.8  # Higher threshold for important patterns

# Initial context atoms to inject
initial_context:
  - content: "This is a React TypeScript application using Vite for bundling"
    importance: 1.5
    tags: ["tech_stack", "build_system"]
    
  - content: "Follow atomic design principles for component organization"
    importance: 1.3
    tags: ["architecture", "components"]
    
  - content: "Use ESLint and Prettier for code formatting"
    importance: 1.1
    tags: ["tooling", "code_quality"]

# Project-specific protocols
protocols:
  - name: "feature_development"
    intent: "Develop new features following project patterns"
    steps: ["plan_component_structure", "implement_logic", "add_tests", "update_docs"]
    
  - name: "bug_fixing"
    intent: "Systematically debug and fix issues"
    steps: ["reproduce_issue", "isolate_problem", "implement_fix", "verify_solution"]

# Development workflows
workflows:
  startup:
    - "inject_tech_stack_context"
    - "load_recent_work_context"
    - "activate_project_protocols"
  
  commit:
    - "capture_change_context"
    - "update_learning_patterns"
```

### Automatic Project Context Loading

Create a project initializer script:

```python
#!/usr/bin/env python3
# ~/.local/bin/init_project_context.py

import yaml
import asyncio
import sys
from pathlib import Path
from mcp_client_example import ContextEngineeringClient

async def load_project_context(project_config_path: str):
    """Load project-specific context into MCP"""
    
    config_path = Path(project_config_path)
    if not config_path.exists():
        print(f"No project config found at {config_path}")
        return
    
    with open(config_path, 'r') as f:
        config = yaml.safe_load(f)
    
    async with ContextEngineeringClient().connect() as client:
        print(f"🧠 Loading context for project: {config.get('project', {}).get('name', 'Unknown')}")
        
        # Inject initial context atoms
        for atom_config in config.get('initial_context', []):
            await client.inject_context(
                atom_config['content'],
                importance=atom_config.get('importance', 1.0),
                tags=atom_config.get('tags', [])
            )
            print(f"  ✅ Injected: {atom_config['content'][:50]}...")
        
        # Create project protocols
        for protocol_config in config.get('protocols', []):
            await client.create_protocol_shell(
                intent=protocol_config['intent'],
                process_steps=protocol_config['steps'],
                input_params={"project_context": config['project']},
                output_schema={"result": "completion_status"}
            )
            print(f"  🔧 Created protocol: {protocol_config['name']}")
        
        print("✅ Project context loaded successfully!")

if __name__ == "__main__":
    config_file = sys.argv[1] if len(sys.argv) > 1 else ".context_project.yaml"
    asyncio.run(load_project_context(config_file))
```

## Development Workflow Integration

### Git Hooks Integration

**.git/hooks/post-checkout** (auto-start MCP on branch switch):
```bash
#!/bin/bash
# Auto-start Context MCP when switching branches

# Check if this is a branch switch (not file checkout)
if [ $3 == 1 ]; then
  echo "🧠 Branch switch detected, ensuring Context MCP is running..."
  
  if ! pgrep -f context_engineering_mcp.py > /dev/null; then
    python ~/.local/bin/context_engineering_mcp.py &
    echo "Started Context Engineering MCP"
  fi
  
  # Load branch-specific context if available
  if [ -f ".context_project.yaml" ]; then
    python ~/.local/bin/init_project_context.py
  fi
fi
```

### Docker Development

**Dockerfile** for containerized development:
```dockerfile
FROM python:3.11-slim

# Install Context Engineering MCP
COPY context_engineering_mcp.py /usr/local/bin/
COPY context_config.yaml /usr/local/bin/
COPY requirements.txt /tmp/

RUN pip install -r /tmp/requirements.txt

# Start MCP server on container startup
CMD ["python", "/usr/local/bin/context_engineering_mcp.py"]
```

**docker-compose.yml**:
```yaml
version: '3.8'
services:
  context-mcp:
    build: .
    ports:
      - "8000:8000"
    volumes:
      - ./project_context:/app/context
      - context_data:/app/data
    environment:
      - CONTEXT_PROJECT_ROOT=/app/context

volumes:
  context_data:
```

### Package.json Scripts (for Node.js projects)

```json
{
  "scripts": {
    "dev": "concurrently \"npm run start-context\" \"npm run start\"",
    "start-context": "python ~/.local/bin/context_engineering_mcp.py",
    "stop-context": "pkill -f context_engineering_mcp.py",
    "init-context": "python ~/.local/bin/init_project_context.py",
    "dev:full": "npm run init-context && npm run dev"
  },
  "devDependencies": {
    "concurrently": "^8.0.0"
  }
}
```

## Claude Desktop Integration

### Global Configuration

Edit `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "context-engineering": {
      "command": "python",
      "args": ["/Users/yourusername/.local/bin/context_engineering_mcp.py"],
      "env": {
        "CONTEXT_CONFIG_PATH": "/Users/yourusername/.local/bin/context_config.yaml",
        "CONTEXT_PROJECT_AUTO_DETECT": "true"
      }
    }
  },
  "globalSettings": {
    "autoStartMCP": ["context-engineering"],
    "contextEngineering": {
      "enabled": true,
      "autoLoadProjectContext": true
    }
  }
}
```

## System-Wide Automation

### macOS LaunchAgent

Create `~/Library/LaunchAgents/com.contextengineering.mcp.plist`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.contextengineering.mcp</string>
    <key>ProgramArguments</key>
    <array>
        <string>python</string>
        <string>/Users/yourusername/.local/bin/context_engineering_mcp.py</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>/Users/yourusername/.context_engineering/mcp.log</string>
    <key>StandardErrorPath</key>
    <string>/Users/yourusername/.context_engineering/mcp.error.log</string>
</dict>
</plist>
```

Load with:
```bash
launchctl load ~/Library/LaunchAgents/com.contextengineering.mcp.plist
```

### Linux Systemd Service

Create `/etc/systemd/user/context-engineering-mcp.service`:

```ini
[Unit]
Description=Context Engineering MCP Server
After=network.target

[Service]
Type=simple
ExecStart=/usr/bin/python /home/yourusername/.local/bin/context_engineering_mcp.py
Restart=always
RestartSec=5
Environment=CONTEXT_CONFIG_PATH=/home/yourusername/.local/bin/context_config.yaml

[Install]
WantedBy=default.target
```

Enable with:
```bash
systemctl --user enable context-engineering-mcp.service
systemctl --user start context-engineering-mcp.service
```

## Usage Summary

**For every new project:**
1. Create `.context_project.yaml` with project-specific configuration
2. Run `init_project_context.py` to load project context
3. The MCP will automatically maintain context throughout development

**Daily workflow:**
1. MCP starts automatically when you open development tools
2. Context accumulates and forms attractors around important patterns
3. Relevant context is automatically retrieved for current tasks
4. Token optimization ensures efficient context window usage

This setup ensures the Context Engineering MCP is always available and automatically configured for your development workflow across all applications!
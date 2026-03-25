#!/bin/bash
# Quick Start Script for Context Engineering MCP
# This script sets up the MCP for global development use

set -e

echo "🧠 Context Engineering MCP - Quick Development Setup"
echo "=" * 50

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Python 3.8+ is available
echo -e "${BLUE}Checking Python version...${NC}"
python_version=$(python3 -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')")
version_check=$(python3 -c "import sys; print('OK' if sys.version_info >= (3, 8) else 'FAIL')")
if [ "$version_check" = "OK" ]; then
    echo -e "${GREEN}✅ Python $python_version detected${NC}"
else
    echo -e "${RED}❌ Python 3.8+ required. Found: $python_version${NC}"
    exit 1
fi

# Create global directories
echo -e "${BLUE}Creating global directories...${NC}"
mkdir -p ~/.local/bin
mkdir -p ~/.context_engineering
mkdir -p ~/.context_engineering/projects

# Copy MCP files to global location
echo -e "${BLUE}Installing Context Engineering MCP globally...${NC}"
cp context_engineering_mcp.py ~/.local/bin/
cp context_config.yaml ~/.local/bin/
cp requirements.txt ~/.local/bin/
cp mcp_client_example.py ~/.local/bin/
cp setup_mcp.py ~/.local/bin/

# Make scripts executable
chmod +x ~/.local/bin/context_engineering_mcp.py
chmod +x ~/.local/bin/setup_mcp.py

# Install Python dependencies
echo -e "${BLUE}Installing Python dependencies...${NC}"
pip3 install --break-system-packages -r requirements.txt

# Create startup script
echo -e "${BLUE}Creating startup script...${NC}"
cat > ~/.local/bin/start-context-mcp.sh << 'EOF'
#!/bin/bash
# Context Engineering MCP Startup Script

# Check if already running
if pgrep -f "context_engineering_mcp.py" > /dev/null; then
    echo "🧠 Context Engineering MCP is already running"
    exit 0
fi

echo "🧠 Starting Context Engineering MCP..."

# Set environment variables
export CONTEXT_MCP_PORT=8000
export CONTEXT_MCP_HOST=localhost
export CONTEXT_DB_PATH="$HOME/.context_engineering/context.db"
export CONTEXT_CONFIG_PATH="$HOME/.local/bin/context_config.yaml"

# Start the server in background
python3 ~/.local/bin/context_engineering_mcp.py &
CONTEXT_MCP_PID=$!

echo "Context MCP started with PID: $CONTEXT_MCP_PID"
echo $CONTEXT_MCP_PID > "$HOME/.context_engineering/mcp.pid"

# Load project context if available
if [ -f ".context_project.yaml" ]; then
    echo "📁 Loading project-specific context..."
    sleep 2  # Give MCP time to start
    python3 ~/.local/bin/init_project_context.py .context_project.yaml
fi

echo "✅ Context Engineering MCP ready!"
EOF

chmod +x ~/.local/bin/start-context-mcp.sh

# Create stop script
cat > ~/.local/bin/stop-context-mcp.sh << 'EOF'
#!/bin/bash
# Stop Context Engineering MCP

if [ -f "$HOME/.context_engineering/mcp.pid" ]; then
    PID=$(cat "$HOME/.context_engineering/mcp.pid")
    if kill -0 $PID 2>/dev/null; then
        kill $PID
        echo "🛑 Context Engineering MCP stopped (PID: $PID)"
        rm "$HOME/.context_engineering/mcp.pid"
    else
        echo "🧠 Context Engineering MCP was not running"
        rm -f "$HOME/.context_engineering/mcp.pid"
    fi
else
    # Fallback: kill by process name
    if pkill -f "context_engineering_mcp.py"; then
        echo "🛑 Context Engineering MCP stopped"
    else
        echo "🧠 Context Engineering MCP was not running"
    fi
fi
EOF

chmod +x ~/.local/bin/stop-context-mcp.sh

# Create project initialization script
cat > ~/.local/bin/init_project_context.py << 'EOF'
#!/usr/bin/env python3
"""
Initialize project-specific context for Context Engineering MCP
"""

import yaml
import asyncio
import sys
import json
import time
from pathlib import Path

# Simple MCP client for initialization
async def inject_project_context(config_path: str):
    """Load project-specific context"""
    
    config_file = Path(config_path)
    if not config_file.exists():
        print(f"❌ No project config found at {config_path}")
        return False
    
    try:
        with open(config_file, 'r') as f:
            config = yaml.safe_load(f)
    except Exception as e:
        print(f"❌ Failed to load config: {e}")
        return False
    
    project_name = config.get('project', {}).get('name', 'Unknown Project')
    print(f"📁 Loading context for: {project_name}")
    
    # For now, just save the config to a known location for the MCP to pick up
    # In a full implementation, this would use the MCP client
    context_dir = Path.home() / '.context_engineering' / 'projects'
    context_dir.mkdir(exist_ok=True)
    
    project_file = context_dir / f"{project_name.lower().replace(' ', '_')}.yaml"
    with open(project_file, 'w') as f:
        yaml.dump(config, f)
    
    print(f"✅ Project context saved to {project_file}")
    return True

if __name__ == "__main__":
    config_file = sys.argv[1] if len(sys.argv) > 1 else ".context_project.yaml"
    success = asyncio.run(inject_project_context(config_file))
    sys.exit(0 if success else 1)
EOF

chmod +x ~/.local/bin/init_project_context.py

# Add to PATH in shell profiles
echo -e "${BLUE}Adding to shell PATH...${NC}"

# Function to add to shell profile
add_to_shell_profile() {
    local shell_profile=$1
    local path_export='export PATH="$HOME/.local/bin:$PATH"'
    local aliases='
# Context Engineering MCP aliases
alias start-context="~/.local/bin/start-context-mcp.sh"
alias stop-context="~/.local/bin/stop-context-mcp.sh"
alias context-status="pgrep -f context_engineering_mcp.py > /dev/null && echo \"🧠 Running\" || echo \"💤 Stopped\""

# Auto-start Context MCP for development directories
function dev_cd() {
    builtin cd "$@"
    
    # Check if this is a development directory
    if [[ -f ".context_project.yaml" || -f "package.json" || -f "Cargo.toml" || -f "pyproject.toml" || -f "requirements.txt" ]]; then
        # Check if MCP is running
        if ! pgrep -f context_engineering_mcp.py > /dev/null; then
            echo "🧠 Development directory detected, starting Context Engineering MCP..."
            start-context
        fi
    fi
}

# Optional: alias cd to dev_cd for automatic startup
# alias cd=dev_cd
'
    
    if [ -f "$shell_profile" ]; then
        # Check if already added
        if ! grep -q "Context Engineering MCP" "$shell_profile"; then
            echo "$path_export" >> "$shell_profile"
            echo "$aliases" >> "$shell_profile"
            echo -e "${GREEN}✅ Added to $shell_profile${NC}"
        else
            echo -e "${YELLOW}⚠️  Already configured in $shell_profile${NC}"
        fi
    else
        echo "$path_export" > "$shell_profile"
        echo "$aliases" >> "$shell_profile"
        echo -e "${GREEN}✅ Created $shell_profile${NC}"
    fi
}

# Add to common shell profiles
add_to_shell_profile ~/.bashrc
add_to_shell_profile ~/.zshrc

# Create example project configuration
echo -e "${BLUE}Creating example project configuration...${NC}"
cat > ~/.local/bin/example_project_context.yaml << 'EOF'
# Example project configuration for Context Engineering MCP
# Copy this to your project root as .context_project.yaml

project:
  name: "Example Project"
  type: "web_application"
  tech_stack: ["React", "TypeScript", "Node.js"]
  description: "An example web application using modern tools"

# Project-specific field parameters
field_parameters:
  decay_rate: 0.03  # Slower decay for longer projects
  attractor_threshold: 0.8  # Higher threshold for stable patterns

# Initial context to inject when starting development
initial_context:
  - content: "This project uses React with TypeScript for the frontend"
    importance: 1.5
    tags: ["tech_stack", "frontend"]
    
  - content: "Follow atomic design principles for component organization"
    importance: 1.3
    tags: ["architecture", "best_practices"]
    
  - content: "Use ESLint and Prettier for code formatting and quality"
    importance: 1.1
    tags: ["tooling", "code_quality"]

# Development protocols
protocols:
  - name: "feature_development"
    intent: "Develop new features systematically"
    steps: 
      - "analyze_requirements"
      - "design_component_structure" 
      - "implement_functionality"
      - "write_tests"
      - "update_documentation"
    
  - name: "bug_investigation"
    intent: "Systematically investigate and fix bugs"
    steps:
      - "reproduce_issue"
      - "analyze_error_logs"
      - "isolate_root_cause"
      - "implement_fix"
      - "verify_solution"

# Workflow automation
workflows:
  startup:
    - "load_tech_stack_context"
    - "review_recent_changes"
    - "activate_development_protocols"
  
  commit:
    - "capture_change_summary"
    - "update_learning_patterns"
    - "strengthen_successful_patterns"
EOF

# Configure Claude Desktop if possible
echo -e "${BLUE}Attempting to configure Claude Desktop...${NC}"
CLAUDE_CONFIG_DIR="$HOME/Library/Application Support/Claude"
CLAUDE_CONFIG_FILE="$CLAUDE_CONFIG_DIR/claude_desktop_config.json"

if [ -d "$CLAUDE_CONFIG_DIR" ]; then
    mkdir -p "$CLAUDE_CONFIG_DIR"
    
    # Create or update Claude Desktop configuration
    if [ -f "$CLAUDE_CONFIG_FILE" ]; then
        # Backup existing config
        cp "$CLAUDE_CONFIG_FILE" "$CLAUDE_CONFIG_FILE.backup"
        echo -e "${YELLOW}⚠️  Backed up existing Claude config${NC}"
    fi
    
    # Create new configuration
    cat > "$CLAUDE_CONFIG_FILE" << EOF
{
  "mcpServers": {
    "context-engineering": {
      "command": "python3",
      "args": ["$HOME/.local/bin/context_engineering_mcp.py"],
      "env": {
        "CONTEXT_CONFIG_PATH": "$HOME/.local/bin/context_config.yaml",
        "CONTEXT_PROJECT_AUTO_DETECT": "true"
      }
    }
  }
}
EOF
    
    echo -e "${GREEN}✅ Claude Desktop configured${NC}"
else
    echo -e "${YELLOW}⚠️  Claude Desktop not found, manual configuration needed${NC}"
fi

# Test the installation
echo -e "${BLUE}Testing installation...${NC}"
if python3 -c "import yaml, sqlite3; print('Dependencies OK')" 2>/dev/null; then
    echo -e "${GREEN}✅ Python dependencies verified${NC}"
else
    echo -e "${RED}❌ Dependency test failed${NC}"
    exit 1
fi

# Create a test project
echo -e "${BLUE}Creating test setup...${NC}"
mkdir -p ~/.context_engineering/test_project
cd ~/.context_engineering/test_project
cp ~/.local/bin/example_project_context.yaml .context_project.yaml

echo -e "${GREEN}🎉 Context Engineering MCP setup complete!${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo "1. ${YELLOW}Restart your terminal${NC} to load new PATH and aliases"
echo "2. ${YELLOW}cd ${HOME}/.context_engineering/test_project${NC} and run ${YELLOW}start-context${NC}"
echo "3. Create ${YELLOW}.context_project.yaml${NC} files in your development projects"
echo "4. Use ${YELLOW}context-status${NC} to check if MCP is running"
echo "5. If using Claude Desktop, restart it to load the MCP server"
echo ""
echo -e "${BLUE}Available commands:${NC}"
echo "• ${YELLOW}start-context${NC} - Start the Context Engineering MCP"
echo "• ${YELLOW}stop-context${NC} - Stop the Context Engineering MCP"  
echo "• ${YELLOW}context-status${NC} - Check if MCP is running"
echo ""
echo -e "${BLUE}Documentation:${NC}"
echo "• Example config: ${YELLOW}~/.local/bin/example_project_context.yaml${NC}"
echo "• Integration guide: ${YELLOW}$(pwd)/dev_integration_guide.md${NC}"
echo ""
echo -e "${GREEN}Happy context engineering! 🧠${NC}"
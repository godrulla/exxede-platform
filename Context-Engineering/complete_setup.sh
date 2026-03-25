#!/bin/bash
# Complete Setup Script for Context Engineering MCP with Claude Integration
# This script sets up automatic startup and /init command integration

set -e

echo "🧠 Context Engineering MCP - Complete Claude Integration Setup"
echo "================================================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get the current directory (where the script is located)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo -e "${BLUE}Script directory: ${SCRIPT_DIR}${NC}"

# Step 1: Run the basic setup
echo -e "${BLUE}Step 1: Running basic MCP setup...${NC}"
if [ -f "${SCRIPT_DIR}/quick_start_script.sh" ]; then
    bash "${SCRIPT_DIR}/quick_start_script.sh"
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Basic setup completed${NC}"
    else
        echo -e "${RED}❌ Basic setup failed${NC}"
        exit 1
    fi
else
    echo -e "${RED}❌ quick_start_script.sh not found${NC}"
    exit 1
fi

# Step 2: Setup auto-startup integration
echo -e "${BLUE}Step 2: Setting up Claude Desktop auto-startup...${NC}"
python3 "${SCRIPT_DIR}/claude_auto_startup.py" --setup
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Auto-startup integration configured${NC}"
else
    echo -e "${YELLOW}⚠️  Auto-startup setup had issues, continuing...${NC}"
fi

# Step 3: Setup /init slash command
echo -e "${BLUE}Step 3: Setting up /init slash command integration...${NC}"
python3 "${SCRIPT_DIR}/init_slash_command.py"
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ /init command integration configured${NC}"
else
    echo -e "${YELLOW}⚠️  /init setup had issues, continuing...${NC}"
fi

# Step 4: Copy auto-startup files to global location
echo -e "${BLUE}Step 4: Installing auto-startup files globally...${NC}"
cp "${SCRIPT_DIR}/claude_auto_startup.py" ~/.local/bin/
cp "${SCRIPT_DIR}/init_slash_command.py" ~/.local/bin/
chmod +x ~/.local/bin/claude_auto_startup.py
chmod +x ~/.local/bin/init_slash_command.py

echo -e "${GREEN}✅ Auto-startup files installed${NC}"

# Step 5: Create macOS LaunchAgent for auto-startup (optional)
echo -e "${BLUE}Step 5: Setting up system-level auto-startup (optional)...${NC}"
read -p "Do you want Context Engineering MCP to start automatically when you log in? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    
    PLIST_FILE="$HOME/Library/LaunchAgents/com.contextengineering.mcp.plist"
    
    cat > "$PLIST_FILE" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>com.contextengineering.mcp</string>
    <key>ProgramArguments</key>
    <array>
        <string>python3</string>
        <string>$HOME/.local/bin/claude_auto_startup.py</string>
        <string>--start-mcp</string>
    </array>
    <key>RunAtLoad</key>
    <true/>
    <key>KeepAlive</key>
    <true/>
    <key>StandardOutPath</key>
    <string>$HOME/.context_engineering/auto_startup.log</string>
    <key>StandardErrorPath</key>
    <string>$HOME/.context_engineering/auto_startup.error.log</string>
    <key>WorkingDirectory</key>
    <string>$HOME</string>
    <key>EnvironmentVariables</key>
    <dict>
        <key>PATH</key>
        <string>/usr/local/bin:/usr/bin:/bin:$HOME/.local/bin</string>
    </dict>
</dict>
</plist>
EOF
    
    # Load the LaunchAgent
    launchctl load "$PLIST_FILE" 2>/dev/null || true
    
    echo -e "${GREEN}✅ System auto-startup configured${NC}"
    echo -e "${BLUE}   LaunchAgent created: ${PLIST_FILE}${NC}"
else
    echo -e "${YELLOW}⏭️  Skipping system auto-startup${NC}"
fi

# Step 6: Create test project and demonstrate
echo -e "${BLUE}Step 6: Creating test project...${NC}"
TEST_PROJECT_DIR="$HOME/.context_engineering/demo_project"
mkdir -p "$TEST_PROJECT_DIR"
cd "$TEST_PROJECT_DIR"

# Create a sample project structure
cat > package.json << 'EOF'
{
  "name": "context-engineering-demo",
  "version": "1.0.0",
  "description": "Demo project for Context Engineering MCP",
  "scripts": {
    "start": "echo 'Starting demo project...'",
    "test": "echo 'Running tests...'"
  },
  "dependencies": {
    "react": "^18.0.0",
    "typescript": "^5.0.0"
  }
}
EOF

cat > README.md << 'EOF'
# Context Engineering Demo Project

This is a demonstration project for the Context Engineering MCP system.

## Features
- Automatic context detection
- Project-specific field dynamics
- Protocol shell integration
- Neural field attractors

## Usage
Run `/init` in Claude to initialize context-aware assistance.
EOF

cat > .context_project.yaml << 'EOF'
project:
  name: "Context Engineering Demo"
  type: "demonstration"
  description: "Demo project showing Context Engineering MCP capabilities"
  
field_parameters:
  decay_rate: 0.02
  attractor_threshold: 0.8
  
initial_context:
  - content: "This is a demonstration project for Context Engineering MCP"
    importance: 1.5
    tags: ["demo", "context_engineering"]
    
  - content: "The project demonstrates automatic context detection and field dynamics"
    importance: 1.3
    tags: ["features", "demonstration"]
    
protocols:
  - name: "demo_workflow"
    intent: "Demonstrate Context Engineering capabilities"
    steps: ["detect_context", "create_attractors", "optimize_field", "show_results"]
EOF

echo -e "${GREEN}✅ Test project created at ${TEST_PROJECT_DIR}${NC}"

# Step 7: Update shell configurations with advanced features
echo -e "${BLUE}Step 7: Adding advanced shell integration...${NC}"

ADVANCED_SHELL_CONFIG='
# Advanced Context Engineering MCP Integration

# Function to automatically start MCP for development directories
function smart_cd() {
    builtin cd "$@"
    
    # Check if this looks like a development directory
    if [[ -f ".context_project.yaml" ]] || 
       [[ -f "package.json" ]] || 
       [[ -f "pyproject.toml" ]] || 
       [[ -f "requirements.txt" ]] || 
       [[ -f "Cargo.toml" ]] || 
       [[ -f "go.mod" ]] || 
       [[ -f "pom.xml" ]] || 
       [[ -d ".git" ]]; then
        
        echo "🧠 Development directory detected"
        
        # Check if MCP is running
        if ! pgrep -f "context_engineering_mcp.py" > /dev/null; then
            echo "🚀 Starting Context Engineering MCP..."
            ~/.local/bin/claude_auto_startup.py --start-mcp --project-path "$(pwd)" &
            
            # Wait a moment and show status
            sleep 2
            echo "✅ Context Engineering MCP ready for $(basename $(pwd))"
        else
            echo "✅ Context Engineering MCP already running"
        fi
        
        # Show quick project info if config exists
        if [[ -f ".context_project.yaml" ]]; then
            echo "📁 Project context available - use /init in Claude to load"
        fi
    fi
}

# Enhanced aliases
alias cd="smart_cd"
alias mcp-status="~/.local/bin/claude_auto_startup.py --status"
alias mcp-start="~/.local/bin/claude_auto_startup.py --start-mcp"
alias mcp-stop="~/.local/bin/claude_auto_startup.py --stop-mcp"
alias mcp-init="~/.local/bin/context_init.py"

# Function to create new project with Context Engineering
function new-context-project() {
    local project_name="$1"
    if [[ -z "$project_name" ]]; then
        echo "Usage: new-context-project <project_name>"
        return 1
    fi
    
    mkdir -p "$project_name"
    cd "$project_name"
    
    # Create basic .context_project.yaml
    cat > .context_project.yaml << EOF
project:
  name: "$project_name"
  type: "development"
  description: "Development project with Context Engineering integration"
  
field_parameters:
  decay_rate: 0.03
  attractor_threshold: 0.75
  
initial_context:
  - content: "New development project: $project_name"
    importance: 1.4
    tags: ["project", "development"]
    
protocols:
  - name: "development_workflow"
    intent: "Standard development workflow for this project"
    steps: ["plan", "implement", "test", "document"]
EOF
    
    echo "✅ Created new Context Engineering project: $project_name"
    echo "🚀 Run 'mcp-start' to initialize context"
}

# Function to show context status
function context-info() {
    echo "🧠 Context Engineering MCP Status"
    echo "================================="
    
    # Check if MCP is running
    if pgrep -f "context_engineering_mcp.py" > /dev/null; then
        echo "Status: ✅ Running"
        
        # Show current directory context
        if [[ -f ".context_project.yaml" ]]; then
            echo "Project Config: ✅ Found"
            if command -v yq > /dev/null; then
                PROJECT_NAME=$(yq e ".project.name" .context_project.yaml 2>/dev/null || echo "Unknown")
                echo "Project Name: $PROJECT_NAME"
            fi
        else
            echo "Project Config: ❌ Not found"
        fi
        
        # Show database location
        if [[ -f "$HOME/.context_engineering/context.db" ]]; then
            echo "Context Database: ✅ Available"
        else
            echo "Context Database: ❌ Not found"
        fi
    else
        echo "Status: ❌ Stopped"
        echo "Run 'mcp-start' to start the Context Engineering MCP"
    fi
}
'

# Add to shell profiles
for shell_profile in ~/.bashrc ~/.zshrc; do
    if [[ -f "$shell_profile" ]]; then
        if ! grep -q "Advanced Context Engineering MCP Integration" "$shell_profile"; then
            echo "$ADVANCED_SHELL_CONFIG" >> "$shell_profile"
            echo -e "${GREEN}✅ Enhanced shell integration added to $shell_profile${NC}"
        else
            echo -e "${YELLOW}⚠️  Shell integration already exists in $shell_profile${NC}"
        fi
    fi
done

# Step 8: Final verification and instructions
echo -e "${BLUE}Step 8: Final verification...${NC}"

# Test that all components are in place
REQUIRED_FILES=(
    "$HOME/.local/bin/context_engineering_mcp.py"
    "$HOME/.local/bin/claude_auto_startup.py"
    "$HOME/.local/bin/context_init.py"
    "$HOME/.local/bin/context_config.yaml"
)

ALL_GOOD=true
for file in "${REQUIRED_FILES[@]}"; do
    if [[ -f "$file" ]]; then
        echo -e "${GREEN}✅ $file${NC}"
    else
        echo -e "${RED}❌ $file${NC}"
        ALL_GOOD=false
    fi
done

# Check Claude Desktop config
CLAUDE_CONFIG="$HOME/Library/Application Support/Claude/claude_desktop_config.json"
if [[ -f "$CLAUDE_CONFIG" ]]; then
    if grep -q "context-engineering" "$CLAUDE_CONFIG"; then
        echo -e "${GREEN}✅ Claude Desktop configuration${NC}"
    else
        echo -e "${YELLOW}⚠️  Claude Desktop config exists but may need manual update${NC}"
    fi
else
    echo -e "${YELLOW}⚠️  Claude Desktop config not found (manual setup needed)${NC}"
fi

echo ""
echo -e "${BLUE}🎉 Setup Complete!${NC}"
echo "==================="

if $ALL_GOOD; then
    echo -e "${GREEN}✅ All components installed successfully${NC}"
else
    echo -e "${YELLOW}⚠️  Some components may need manual attention${NC}"
fi

echo ""
echo -e "${BLUE}📋 Next Steps:${NC}"
echo "1. ${YELLOW}Restart your terminal${NC} to load new shell functions"
echo "2. ${YELLOW}Restart Claude Desktop${NC} to load the MCP server"
echo "3. ${YELLOW}Navigate to any project directory${NC}"
echo "4. ${YELLOW}Type '/init' in Claude${NC} to start Context Engineering"
echo ""
echo -e "${BLUE}🧪 Test the Setup:${NC}"
echo "cd $TEST_PROJECT_DIR"
echo "mcp-start"
echo "# Then in Claude Desktop, type: /init"
echo ""
echo -e "${BLUE}🛠️  Available Commands:${NC}"
echo "• ${YELLOW}mcp-start${NC} - Start Context Engineering MCP"
echo "• ${YELLOW}mcp-stop${NC} - Stop Context Engineering MCP"
echo "• ${YELLOW}mcp-status${NC} - Check MCP status"
echo "• ${YELLOW}context-info${NC} - Show detailed context information"
echo "• ${YELLOW}new-context-project <name>${NC} - Create new project with context"
echo ""
echo -e "${BLUE}📚 Usage:${NC}"
echo "• MCP auto-starts when you enter development directories"
echo "• Use ${YELLOW}/init${NC} in Claude to initialize project context"
echo "• Context persists and learns from your patterns"
echo "• Token usage is automatically optimized"
echo ""
echo -e "${GREEN}Happy context engineering! 🧠✨${NC}"
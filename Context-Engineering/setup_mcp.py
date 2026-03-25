#!/usr/bin/env python3
"""
Setup script for Context Engineering MCP Server

This script helps set up and configure the Context Engineering MCP server
for use with your LLM applications.
"""

import os
import sys
import subprocess
import json
from pathlib import Path

def install_dependencies():
    """Install required dependencies"""
    print("📦 Installing dependencies...")
    try:
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        print("✅ Dependencies installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Failed to install dependencies: {e}")
        return False

def create_mcp_config():
    """Create MCP server configuration for Claude Desktop"""
    config_dir = Path.home() / "Library" / "Application Support" / "Claude"
    config_file = config_dir / "claude_desktop_config.json"
    
    # Current directory where the MCP server is located
    current_dir = Path(__file__).parent.absolute()
    
    mcp_config = {
        "mcpServers": {
            "context-engineering": {
                "command": "python",
                "args": [str(current_dir / "context_engineering_mcp.py")],
                "env": {
                    "CONTEXT_CONFIG_PATH": str(current_dir / "context_config.yaml")
                }
            }
        }
    }
    
    # Create config directory if it doesn't exist
    config_dir.mkdir(parents=True, exist_ok=True)
    
    # Read existing config if it exists
    existing_config = {}
    if config_file.exists():
        try:
            with open(config_file, 'r') as f:
                existing_config = json.load(f)
        except json.JSONDecodeError:
            print("⚠️  Existing config file is malformed, creating new one")
    
    # Merge configurations
    if "mcpServers" not in existing_config:
        existing_config["mcpServers"] = {}
    
    existing_config["mcpServers"]["context-engineering"] = mcp_config["mcpServers"]["context-engineering"]
    
    # Write updated config
    try:
        with open(config_file, 'w') as f:
            json.dump(existing_config, f, indent=2)
        print(f"✅ MCP configuration written to {config_file}")
        return True
    except Exception as e:
        print(f"❌ Failed to write MCP configuration: {e}")
        return False

def test_mcp_server():
    """Test the MCP server functionality"""
    print("🧪 Testing MCP server...")
    try:
        # Import the server to check for syntax errors
        import context_engineering_mcp
        print("✅ MCP server imports successfully")
        
        # Test configuration loading
        if Path("context_config.yaml").exists():
            import yaml
            with open("context_config.yaml", 'r') as f:
                config = yaml.safe_load(f)
            print("✅ Configuration file loads successfully")
        
        # Test database initialization
        from context_engineering_mcp import ContextDatabase
        db = ContextDatabase(db_path="test_context.db")
        print("✅ Database initializes successfully")
        
        # Clean up test database
        if Path("test_context.db").exists():
            Path("test_context.db").unlink()
        
        return True
    except Exception as e:
        print(f"❌ MCP server test failed: {e}")
        return False

def run_demo():
    """Run the demonstration client"""
    print("🚀 Running demonstration...")
    try:
        subprocess.check_call([sys.executable, "mcp_client_example.py"])
        return True
    except subprocess.CalledProcessError as e:
        print(f"❌ Demonstration failed: {e}")
        return False
    except KeyboardInterrupt:
        print("\n⏹️  Demonstration stopped by user")
        return True

def main():
    """Main setup process"""
    print("🧠 Context Engineering MCP Setup")
    print("=" * 40)
    
    # Check Python version
    if sys.version_info < (3, 8):
        print("❌ Python 3.8 or higher is required")
        return False
    
    print(f"✅ Python {sys.version_info.major}.{sys.version_info.minor} detected")
    
    # Step 1: Install dependencies
    if not install_dependencies():
        return False
    
    # Step 2: Test MCP server
    if not test_mcp_server():
        return False
    
    # Step 3: Create MCP configuration
    if not create_mcp_config():
        return False
    
    print("\n🎉 Setup completed successfully!")
    print("\nNext steps:")
    print("1. Restart Claude Desktop to load the new MCP server")
    print("2. In Claude Desktop, you should see 'context-engineering' in the MCP servers list")
    print("3. Try using the context engineering tools in your conversations")
    
    # Optional: Run demonstration
    print("\nWould you like to run a demonstration? (y/N)")
    response = input().strip().lower()
    if response in ['y', 'yes']:
        run_demo()
    
    print("\n📚 For more information, see:")
    print("- README.md for framework overview")
    print("- context_config.yaml for configuration options")
    print("- mcp_client_example.py for usage examples")
    
    return True

if __name__ == "__main__":
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n⏹️  Setup interrupted by user")
        sys.exit(1)
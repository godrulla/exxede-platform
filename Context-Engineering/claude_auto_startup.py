#!/usr/bin/env python3
"""
Claude Auto-Startup Integration for Context Engineering MCP

This script creates automatic startup integration for the Context Engineering MCP
whenever Claude Desktop is opened or when /init is run.
"""

import os
import sys
import json
import subprocess
import time
import psutil
import signal
import atexit
from pathlib import Path
from typing import Dict, Any, Optional
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(Path.home() / '.context_engineering' / 'auto_startup.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger("claude_auto_startup")

class ClaudeIntegrationManager:
    """Manages automatic startup and integration with Claude Desktop"""
    
    def __init__(self):
        self.home_dir = Path.home()
        self.context_dir = self.home_dir / '.context_engineering'
        self.context_dir.mkdir(exist_ok=True)
        
        self.mcp_script = self.home_dir / '.local' / 'bin' / 'context_engineering_mcp.py'
        self.pid_file = self.context_dir / 'mcp.pid'
        self.startup_log = self.context_dir / 'startup.log'
        
        # Claude Desktop paths
        self.claude_config_dir = self.home_dir / 'Library' / 'Application Support' / 'Claude'
        self.claude_config_file = self.claude_config_dir / 'claude_desktop_config.json'
        
    def is_mcp_running(self) -> bool:
        """Check if Context Engineering MCP is already running"""
        try:
            # Check via PID file
            if self.pid_file.exists():
                with open(self.pid_file, 'r') as f:
                    pid = int(f.read().strip())
                    return psutil.pid_exists(pid)
        except (ValueError, FileNotFoundError):
            pass
        
        # Fallback: check by process name
        for proc in psutil.process_iter(['pid', 'cmdline']):
            try:
                cmdline = ' '.join(proc.info['cmdline'] or [])
                if 'context_engineering_mcp.py' in cmdline:
                    return True
            except (psutil.NoSuchProcess, psutil.AccessDenied):
                continue
        
        return False
    
    def start_mcp(self, project_path: Optional[str] = None) -> bool:
        """Start the Context Engineering MCP server"""
        if self.is_mcp_running():
            logger.info("Context Engineering MCP is already running")
            return True
        
        try:
            logger.info("Starting Context Engineering MCP...")
            
            # Set environment variables
            env = os.environ.copy()
            env.update({
                'CONTEXT_MCP_PORT': '8000',
                'CONTEXT_MCP_HOST': 'localhost',
                'CONTEXT_DB_PATH': str(self.context_dir / 'context.db'),
                'CONTEXT_CONFIG_PATH': str(self.home_dir / '.local' / 'bin' / 'context_config.yaml')
            })
            
            if project_path:
                env['CONTEXT_PROJECT_ROOT'] = project_path
            
            # Start the MCP server
            process = subprocess.Popen(
                [sys.executable, str(self.mcp_script)],
                env=env,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                start_new_session=True
            )
            
            # Save PID
            with open(self.pid_file, 'w') as f:
                f.write(str(process.pid))
            
            # Wait a bit to ensure it started successfully
            time.sleep(2)
            
            if process.poll() is None:  # Still running
                logger.info(f"Context Engineering MCP started successfully (PID: {process.pid})")
                
                # Load project context if available
                if project_path:
                    self.load_project_context(project_path)
                
                return True
            else:
                logger.error("Context Engineering MCP failed to start")
                return False
                
        except Exception as e:
            logger.error(f"Failed to start Context Engineering MCP: {e}")
            return False
    
    def stop_mcp(self) -> bool:
        """Stop the Context Engineering MCP server"""
        try:
            if self.pid_file.exists():
                with open(self.pid_file, 'r') as f:
                    pid = int(f.read().strip())
                
                if psutil.pid_exists(pid):
                    os.kill(pid, signal.SIGTERM)
                    time.sleep(1)
                    
                    if psutil.pid_exists(pid):
                        os.kill(pid, signal.SIGKILL)
                
                self.pid_file.unlink()
                logger.info("Context Engineering MCP stopped")
                return True
        except Exception as e:
            logger.error(f"Error stopping MCP: {e}")
        
        # Fallback: kill by process name
        try:
            subprocess.run(['pkill', '-f', 'context_engineering_mcp.py'], check=False)
            logger.info("Context Engineering MCP stopped (fallback method)")
            return True
        except Exception as e:
            logger.error(f"Failed to stop MCP: {e}")
            return False
    
    def load_project_context(self, project_path: str) -> bool:
        """Load project-specific context if available"""
        project_config = Path(project_path) / '.context_project.yaml'
        if project_config.exists():
            try:
                init_script = self.home_dir / '.local' / 'bin' / 'init_project_context.py'
                subprocess.run([
                    sys.executable, str(init_script), str(project_config)
                ], check=True, timeout=30)
                logger.info(f"Loaded project context from {project_config}")
                return True
            except subprocess.TimeoutExpired:
                logger.warning("Project context loading timed out")
            except Exception as e:
                logger.error(f"Failed to load project context: {e}")
        
        return False
    
    def setup_claude_desktop_integration(self) -> bool:
        """Setup Claude Desktop to automatically start MCP"""
        try:
            self.claude_config_dir.mkdir(parents=True, exist_ok=True)
            
            # Read existing config
            config = {}
            if self.claude_config_file.exists():
                with open(self.claude_config_file, 'r') as f:
                    config = json.load(f)
            
            # Ensure mcpServers section exists
            if 'mcpServers' not in config:
                config['mcpServers'] = {}
            
            # Add Context Engineering MCP with auto-startup
            config['mcpServers']['context-engineering'] = {
                "command": "python3",
                "args": [str(self.mcp_script)],
                "env": {
                    "CONTEXT_CONFIG_PATH": str(self.home_dir / '.local' / 'bin' / 'context_config.yaml'),
                    "CONTEXT_PROJECT_AUTO_DETECT": "true",
                    "CONTEXT_AUTO_START": "true"
                }
            }
            
            # Add global settings for auto-startup
            if 'globalSettings' not in config:
                config['globalSettings'] = {}
            
            config['globalSettings'].update({
                'autoStartMCP': ['context-engineering'],
                'contextEngineering': {
                    'enabled': True,
                    'autoStart': True,
                    'autoLoadProjectContext': True
                }
            })
            
            # Write updated config
            with open(self.claude_config_file, 'w') as f:
                json.dump(config, f, indent=2)
            
            logger.info("Claude Desktop configuration updated for auto-startup")
            return True
            
        except Exception as e:
            logger.error(f"Failed to setup Claude Desktop integration: {e}")
            return False
    
    def create_claude_startup_hook(self) -> bool:
        """Create a startup hook that monitors for Claude Desktop launches"""
        hook_script = self.context_dir / 'claude_startup_hook.py'
        
        hook_content = f'''#!/usr/bin/env python3
"""
Claude Desktop Startup Hook
Monitors for Claude Desktop launches and starts Context Engineering MCP
"""

import psutil
import time
import subprocess
import sys
from pathlib import Path

def monitor_claude_startup():
    """Monitor for Claude Desktop process and start MCP"""
    seen_processes = set()
    
    while True:
        try:
            for proc in psutil.process_iter(['pid', 'name', 'cmdline']):
                try:
                    proc_info = proc.info
                    if proc_info['name'] == 'Claude' or 'Claude' in str(proc_info['cmdline']):
                        if proc.pid not in seen_processes:
                            seen_processes.add(proc.pid)
                            print(f"Detected Claude Desktop startup (PID: {{proc.pid}})")
                            
                            # Start Context Engineering MCP
                            subprocess.run([
                                sys.executable, 
                                "{str(self.home_dir / '.local' / 'bin' / 'claude_auto_startup.py')}", 
                                "--start-mcp"
                            ])
                            
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    continue
            
            time.sleep(5)  # Check every 5 seconds
            
        except KeyboardInterrupt:
            print("Stopping Claude startup monitor")
            break
        except Exception as e:
            print(f"Error in startup monitor: {{e}}")
            time.sleep(10)

if __name__ == "__main__":
    monitor_claude_startup()
'''
        
        try:
            with open(hook_script, 'w') as f:
                f.write(hook_content)
            
            hook_script.chmod(0o755)
            logger.info(f"Created Claude startup hook: {hook_script}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to create startup hook: {e}")
            return False
    
    def create_init_command_handler(self) -> bool:
        """Create a handler for /init command integration"""
        init_handler = self.context_dir / 'init_command_handler.py'
        
        handler_content = f'''#!/usr/bin/env python3
"""
/init Command Handler for Context Engineering MCP
Integrates with Claude's /init slash command
"""

import os
import sys
import json
import subprocess
from pathlib import Path

def handle_init_command():
    """Handle /init command by starting MCP and loading context"""
    
    print("🧠 Context Engineering MCP - Initializing...")
    
    # Get current directory for project context
    current_dir = os.getcwd()
    
    # Start the MCP server
    startup_script = Path("{str(self.home_dir / '.local' / 'bin' / 'claude_auto_startup.py')}")
    result = subprocess.run([
        sys.executable, str(startup_script), 
        "--start-mcp", 
        "--project-path", current_dir
    ], capture_output=True, text=True)
    
    if result.returncode == 0:
        print("✅ Context Engineering MCP initialized successfully")
        
        # Show current context status
        print("\\n📊 Context Status:")
        print(f"   • Project Path: {{current_dir}}")
        
        # Check for project configuration
        project_config = Path(current_dir) / '.context_project.yaml'
        if project_config.exists():
            print(f"   • Project Config: Found ({'{project_config}'})")
        else:
            print("   • Project Config: Not found (using default context)")
        
        # Show available context tools
        print("\\n🛠️  Available Context Tools:")
        print("   • inject_context - Add new context to the neural field")
        print("   • retrieve_context - Get relevant context for your query")
        print("   • optimize_context - Optimize token usage automatically")
        print("   • create_protocol_shell - Create structured workflows")
        print("   • measure_field_state - View field metrics and attractors")
        
        print("\\n🚀 Ready for context-aware assistance!")
        
    else:
        print(f"❌ Failed to initialize Context Engineering MCP: {{result.stderr}}")
        return False
    
    return True

if __name__ == "__main__":
    handle_init_command()
'''
        
        try:
            with open(init_handler, 'w') as f:
                f.write(handler_content)
            
            init_handler.chmod(0o755)
            logger.info(f"Created /init command handler: {init_handler}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to create init handler: {e}")
            return False

def main():
    """Main entry point for Claude auto-startup integration"""
    manager = ClaudeIntegrationManager()
    
    if len(sys.argv) > 1:
        command = sys.argv[1]
        
        if command == "--start-mcp":
            project_path = None
            if len(sys.argv) > 3 and sys.argv[2] == "--project-path":
                project_path = sys.argv[3]
            
            success = manager.start_mcp(project_path)
            sys.exit(0 if success else 1)
            
        elif command == "--stop-mcp":
            success = manager.stop_mcp()
            sys.exit(0 if success else 1)
            
        elif command == "--status":
            running = manager.is_mcp_running()
            print(f"Context Engineering MCP: {'Running' if running else 'Stopped'}")
            sys.exit(0)
            
        elif command == "--setup":
            print("🔧 Setting up Claude Desktop integration...")
            
            # Setup Claude Desktop integration
            manager.setup_claude_desktop_integration()
            
            # Create startup hook
            manager.create_claude_startup_hook()
            
            # Create init command handler
            manager.create_init_command_handler()
            
            print("✅ Claude Desktop integration setup complete!")
            print("\\nNext steps:")
            print("1. Restart Claude Desktop to load MCP server")
            print("2. Use /init in any conversation to start Context Engineering")
            print("3. MCP will auto-start when Claude Desktop opens")
            
            sys.exit(0)
    
    else:
        print("Claude Auto-Startup Integration for Context Engineering MCP")
        print("Usage:")
        print("  --setup           Setup Claude Desktop integration")
        print("  --start-mcp       Start the MCP server")
        print("  --stop-mcp        Stop the MCP server")
        print("  --status          Check MCP status")

if __name__ == "__main__":
    main()
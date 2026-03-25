#!/usr/bin/env python3
"""
Context Engineering MCP Server

A Model Context Protocol server that provides intelligent context management
based on the Context-Engineering framework. This server implements:

- Neural field dynamics for context persistence
- Protocol shells for structured operations
- Attractor formation for important context elements
- Memory persistence with resonance-based retrieval
- Token budgeting and optimization

Usage:
    python context_engineering_mcp.py

Then connect your LLM client to this MCP server for enhanced context management.
"""

import asyncio
import json
import logging
from datetime import datetime
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, asdict
from pathlib import Path
import hashlib
import sqlite3
import yaml

# MCP imports (install with: pip install mcp)
from mcp.server import Server
from mcp.server.models import InitializationOptions
from mcp.types import Tool, TextContent, ImageContent, EmbeddedResource

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("context_engineering_mcp")

@dataclass
class ContextAtom:
    """Atomic unit of context information"""
    id: str
    content: str
    importance: float = 1.0
    timestamp: datetime = None
    token_count: int = 0
    tags: List[str] = None
    
    def __post_init__(self):
        if self.timestamp is None:
            self.timestamp = datetime.now()
        if self.tags is None:
            self.tags = []
        if self.token_count == 0:
            self.token_count = len(self.content.split())

@dataclass
class ContextMolecule:
    """Collection of related atoms with examples"""
    id: str
    atoms: List[ContextAtom]
    examples: List[str] = None
    pattern_type: str = "general"
    resonance_score: float = 0.0
    
    def __post_init__(self):
        if self.examples is None:
            self.examples = []

@dataclass
class FieldAttractor:
    """Stable pattern in the neural field"""
    id: str
    pattern: str
    strength: float
    formation_time: datetime
    interactions: List[Dict[str, Any]]
    basin_width: float = 0.6
    
    def __post_init__(self):
        if self.formation_time is None:
            self.formation_time = datetime.now()

class NeuralField:
    """Neural field implementation for context management"""
    
    def __init__(self, 
                 decay_rate: float = 0.05,
                 boundary_permeability: float = 0.8,
                 resonance_bandwidth: float = 0.6,
                 attractor_threshold: float = 0.7):
        self.state: Dict[str, float] = {}
        self.attractors: Dict[str, FieldAttractor] = {}
        self.history: List[Dict[str, Any]] = []
        
        # Field properties
        self.decay_rate = decay_rate
        self.boundary_permeability = boundary_permeability
        self.resonance_bandwidth = resonance_bandwidth
        self.attractor_threshold = attractor_threshold
    
    def inject(self, pattern: str, strength: float = 1.0) -> str:
        """Inject a pattern into the field"""
        # Apply boundary filtering
        effective_strength = strength * self.boundary_permeability
        
        # Check resonance with existing attractors
        for attractor in self.attractors.values():
            resonance = self._calculate_resonance(pattern, attractor.pattern)
            if resonance > 0.2:
                # Attractor pulls pattern toward it
                effective_strength += resonance * 0.3
                attractor.strength += resonance * 0.1
        
        # Update field state
        pattern_id = hashlib.md5(pattern.encode()).hexdigest()[:8]
        if pattern_id in self.state:
            self.state[pattern_id] += effective_strength
        else:
            self.state[pattern_id] = effective_strength
        
        # Record history
        self.history.append({
            "action": "inject",
            "pattern": pattern,
            "pattern_id": pattern_id,
            "strength": effective_strength,
            "timestamp": datetime.now().isoformat()
        })
        
        # Check for attractor formation
        if self.state[pattern_id] > self.attractor_threshold:
            self._form_attractor(pattern_id, pattern)
        
        return pattern_id
    
    def _form_attractor(self, pattern_id: str, pattern: str) -> str:
        """Form a new attractor around a strong pattern"""
        attractor_id = f"attractor_{len(self.attractors)}"
        self.attractors[attractor_id] = FieldAttractor(
            id=attractor_id,
            pattern=pattern,
            strength=self.state[pattern_id],
            formation_time=datetime.now(),
            interactions=[]
        )
        return attractor_id
    
    def _calculate_resonance(self, pattern1: str, pattern2: str) -> float:
        """Calculate resonance between two patterns"""
        words1 = set(pattern1.lower().split())
        words2 = set(pattern2.lower().split())
        
        if not words1 or not words2:
            return 0.0
        
        overlap = len(words1.intersection(words2))
        similarity = overlap / max(len(words1), len(words2))
        
        return similarity * self.resonance_bandwidth
    
    def decay(self) -> None:
        """Apply natural decay to all patterns"""
        for pattern_id in list(self.state.keys()):
            # Patterns that resonate with attractors decay more slowly
            attractor_protection = 0
            for attractor in self.attractors.values():
                resonance = self._calculate_resonance(
                    self._get_pattern_by_id(pattern_id), 
                    attractor.pattern
                )
                attractor_protection += resonance * 0.5
            
            effective_decay = self.decay_rate * (1 - min(attractor_protection, 0.9))
            self.state[pattern_id] *= (1 - effective_decay)
        
        # Remove weak patterns
        self.state = {k: v for k, v in self.state.items() if v > 0.01}
    
    def _get_pattern_by_id(self, pattern_id: str) -> str:
        """Get pattern content by ID from history"""
        for entry in reversed(self.history):
            if entry.get("pattern_id") == pattern_id:
                return entry.get("pattern", "")
        return ""
    
    def get_strongest_patterns(self, limit: int = 5) -> List[Tuple[str, float]]:
        """Get the strongest patterns in the field"""
        sorted_patterns = sorted(self.state.items(), key=lambda x: x[1], reverse=True)
        results = []
        for pattern_id, strength in sorted_patterns[:limit]:
            pattern = self._get_pattern_by_id(pattern_id)
            results.append((pattern, strength))
        return results

class ContextDatabase:
    """SQLite database for persistent context storage"""
    
    def __init__(self, db_path: str = "context_engineering.db"):
        self.db_path = db_path
        self._init_database()
    
    def _init_database(self):
        """Initialize database tables"""
        with sqlite3.connect(self.db_path) as conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS context_atoms (
                    id TEXT PRIMARY KEY,
                    content TEXT NOT NULL,
                    importance REAL DEFAULT 1.0,
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
                    token_count INTEGER DEFAULT 0,
                    tags TEXT DEFAULT '[]'
                );
                
                CREATE TABLE IF NOT EXISTS context_molecules (
                    id TEXT PRIMARY KEY,
                    pattern_type TEXT DEFAULT 'general',
                    resonance_score REAL DEFAULT 0.0,
                    examples TEXT DEFAULT '[]',
                    timestamp TEXT DEFAULT CURRENT_TIMESTAMP
                );
                
                CREATE TABLE IF NOT EXISTS molecule_atoms (
                    molecule_id TEXT,
                    atom_id TEXT,
                    FOREIGN KEY (molecule_id) REFERENCES context_molecules (id),
                    FOREIGN KEY (atom_id) REFERENCES context_atoms (id)
                );
                
                CREATE TABLE IF NOT EXISTS field_state (
                    pattern_id TEXT PRIMARY KEY,
                    pattern TEXT NOT NULL,
                    strength REAL NOT NULL,
                    last_updated TEXT DEFAULT CURRENT_TIMESTAMP
                );
                
                CREATE TABLE IF NOT EXISTS attractors (
                    id TEXT PRIMARY KEY,
                    pattern TEXT NOT NULL,
                    strength REAL NOT NULL,
                    formation_time TEXT DEFAULT CURRENT_TIMESTAMP,
                    basin_width REAL DEFAULT 0.6,
                    interactions TEXT DEFAULT '[]'
                );
            """)
    
    def save_atom(self, atom: ContextAtom):
        """Save a context atom to database"""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                INSERT OR REPLACE INTO context_atoms 
                (id, content, importance, timestamp, token_count, tags)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                atom.id, atom.content, atom.importance,
                atom.timestamp.isoformat(), atom.token_count,
                json.dumps(atom.tags)
            ))
    
    def get_atoms_by_resonance(self, query: str, limit: int = 5) -> List[ContextAtom]:
        """Retrieve atoms that resonate with a query"""
        with sqlite3.connect(self.db_path) as conn:
            # Simple text similarity search for now
            cursor = conn.execute("""
                SELECT id, content, importance, timestamp, token_count, tags
                FROM context_atoms
                WHERE content LIKE ?
                ORDER BY importance DESC
                LIMIT ?
            """, (f"%{query}%", limit))
            
            atoms = []
            for row in cursor.fetchall():
                atoms.append(ContextAtom(
                    id=row[0],
                    content=row[1],
                    importance=row[2],
                    timestamp=datetime.fromisoformat(row[3]),
                    token_count=row[4],
                    tags=json.loads(row[5])
                ))
            return atoms

class ContextEngineeringMCP:
    """Main MCP server implementing Context Engineering principles"""
    
    def __init__(self):
        self.field = NeuralField()
        self.database = ContextDatabase()
        self.config = self._load_config()
        self.server = Server("context-engineering")
        self._setup_tools()
    
    def _load_config(self) -> Dict[str, Any]:
        """Load configuration from YAML file"""
        config_path = Path("context_config.yaml")
        if config_path.exists():
            with open(config_path, 'r') as f:
                return yaml.safe_load(f)
        else:
            # Create default config
            default_config = {
                "token_budget": 4000,
                "max_context_atoms": 20,
                "field_parameters": {
                    "decay_rate": 0.05,
                    "boundary_permeability": 0.8,
                    "resonance_bandwidth": 0.6,
                    "attractor_threshold": 0.7
                },
                "protocols": {
                    "memory_persistence": True,
                    "resonance_scaffolding": True,
                    "auto_pruning": True
                }
            }
            with open(config_path, 'w') as f:
                yaml.dump(default_config, f, default_flow_style=False)
            return default_config
    
    def _setup_tools(self):
        """Setup MCP tools"""
        @self.server.list_tools()
        async def handle_list_tools() -> List[Tool]:
            return [
                Tool(
                    name="inject_context",
                    description="Inject new context into the neural field",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "content": {"type": "string", "description": "Context content to inject"},
                            "importance": {"type": "number", "default": 1.0, "description": "Importance weight"},
                            "tags": {"type": "array", "items": {"type": "string"}, "description": "Context tags"}
                        },
                        "required": ["content"]
                    }
                ),
                Tool(
                    name="retrieve_context",
                    description="Retrieve relevant context based on query",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "query": {"type": "string", "description": "Query to find relevant context"},
                            "limit": {"type": "integer", "default": 5, "description": "Maximum results to return"},
                            "include_field_state": {"type": "boolean", "default": True, "description": "Include neural field state"}
                        },
                        "required": ["query"]
                    }
                ),
                Tool(
                    name="optimize_context",
                    description="Optimize context for token efficiency using field dynamics",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "target_tokens": {"type": "integer", "default": 800, "description": "Target token count"},
                            "preserve_attractors": {"type": "boolean", "default": True, "description": "Preserve strong attractors"}
                        }
                    }
                ),
                Tool(
                    name="create_protocol_shell",
                    description="Create a protocol shell for structured operations",
                    inputSchema={
                        "type": "object",
                        "properties": {
                            "intent": {"type": "string", "description": "Protocol intent/purpose"},
                            "process_steps": {"type": "array", "items": {"type": "string"}, "description": "Process steps"},
                            "input_params": {"type": "object", "description": "Input parameters"},
                            "output_schema": {"type": "object", "description": "Expected output schema"}
                        },
                        "required": ["intent", "process_steps"]
                    }
                ),
                Tool(
                    name="measure_field_state",
                    description="Get current neural field state and metrics",
                    inputSchema={"type": "object", "properties": {}}
                )
            ]
        
        @self.server.call_tool()
        async def handle_call_tool(name: str, arguments: Dict[str, Any]) -> List[TextContent]:
            try:
                if name == "inject_context":
                    return await self._inject_context(arguments)
                elif name == "retrieve_context":
                    return await self._retrieve_context(arguments)
                elif name == "optimize_context":
                    return await self._optimize_context(arguments)
                elif name == "create_protocol_shell":
                    return await self._create_protocol_shell(arguments)
                elif name == "measure_field_state":
                    return await self._measure_field_state(arguments)
                else:
                    return [TextContent(type="text", text=f"Unknown tool: {name}")]
            except Exception as e:
                logger.error(f"Error in tool {name}: {e}")
                return [TextContent(type="text", text=f"Error: {str(e)}")]
    
    async def _inject_context(self, args: Dict[str, Any]) -> List[TextContent]:
        """Inject context into the neural field"""
        content = args["content"]
        importance = args.get("importance", 1.0)
        tags = args.get("tags", [])
        
        # Create context atom
        atom_id = hashlib.md5(content.encode()).hexdigest()[:8]
        atom = ContextAtom(
            id=atom_id,
            content=content,
            importance=importance,
            tags=tags
        )
        
        # Save to database
        self.database.save_atom(atom)
        
        # Inject into field
        pattern_id = self.field.inject(content, importance)
        
        result = {
            "status": "success",
            "atom_id": atom_id,
            "pattern_id": pattern_id,
            "field_strength": self.field.state.get(pattern_id, 0),
            "attractors_formed": len(self.field.attractors)
        }
        
        return [TextContent(type="text", text=json.dumps(result, indent=2))]
    
    async def _retrieve_context(self, args: Dict[str, Any]) -> List[TextContent]:
        """Retrieve relevant context"""
        query = args["query"]
        limit = args.get("limit", 5)
        include_field_state = args.get("include_field_state", True)
        
        # Get resonant atoms from database
        atoms = self.database.get_atoms_by_resonance(query, limit)
        
        # Get field state if requested
        field_patterns = []
        if include_field_state:
            field_patterns = self.field.get_strongest_patterns(limit)
        
        result = {
            "query": query,
            "resonant_atoms": [asdict(atom) for atom in atoms],
            "field_patterns": [{"pattern": p, "strength": s} for p, s in field_patterns],
            "attractors": {aid: {"pattern": attr.pattern, "strength": attr.strength} 
                         for aid, attr in self.field.attractors.items()},
            "total_field_energy": sum(self.field.state.values())
        }
        
        return [TextContent(type="text", text=json.dumps(result, indent=2))]
    
    async def _optimize_context(self, args: Dict[str, Any]) -> List[TextContent]:
        """Optimize context for token efficiency"""
        target_tokens = args.get("target_tokens", 800)
        preserve_attractors = args.get("preserve_attractors", True)
        
        # Apply field decay
        self.field.decay()
        
        # Get current strongest patterns
        strong_patterns = self.field.get_strongest_patterns(10)
        
        # Calculate token usage
        total_tokens = sum(len(pattern.split()) for pattern, _ in strong_patterns)
        
        # Prune if over budget
        optimized_patterns = []
        current_tokens = 0
        
        for pattern, strength in strong_patterns:
            pattern_tokens = len(pattern.split())
            if current_tokens + pattern_tokens <= target_tokens:
                optimized_patterns.append({"pattern": pattern, "strength": strength, "tokens": pattern_tokens})
                current_tokens += pattern_tokens
            elif preserve_attractors and any(attr.pattern == pattern for attr in self.field.attractors.values()):
                # Force include attractor patterns even if over budget
                optimized_patterns.append({"pattern": pattern, "strength": strength, "tokens": pattern_tokens})
                current_tokens += pattern_tokens
        
        result = {
            "target_tokens": target_tokens,
            "actual_tokens": current_tokens,
            "optimization_ratio": current_tokens / max(total_tokens, 1),
            "patterns_kept": len(optimized_patterns),
            "patterns_pruned": len(strong_patterns) - len(optimized_patterns),
            "optimized_context": optimized_patterns
        }
        
        return [TextContent(type="text", text=json.dumps(result, indent=2))]
    
    async def _create_protocol_shell(self, args: Dict[str, Any]) -> List[TextContent]:
        """Create a protocol shell"""
        intent = args["intent"]
        process_steps = args["process_steps"]
        input_params = args.get("input_params", {})
        output_schema = args.get("output_schema", {})
        
        protocol_id = hashlib.md5(intent.encode()).hexdigest()[:8]
        
        protocol_shell = {
            "id": protocol_id,
            "intent": intent,
            "input": input_params,
            "process": [{"name": f"step_{i}", "action": step} for i, step in enumerate(process_steps)],
            "output": output_schema,
            "meta": {
                "version": "1.0.0",
                "created": datetime.now().isoformat(),
                "framework": "context-engineering"
            }
        }
        
        # Inject protocol into field as an attractor
        protocol_pattern = f"Protocol: {intent} - {' → '.join(process_steps)}"
        self.field.inject(protocol_pattern, strength=1.5)  # Higher strength for protocols
        
        return [TextContent(type="text", text=json.dumps(protocol_shell, indent=2))]
    
    async def _measure_field_state(self, args: Dict[str, Any]) -> List[TextContent]:
        """Get current field state metrics"""
        stability = self._calculate_stability()
        coherence = self._calculate_coherence()
        
        metrics = {
            "field_state": {
                "active_patterns": len(self.field.state),
                "total_energy": sum(self.field.state.values()),
                "average_strength": sum(self.field.state.values()) / max(len(self.field.state), 1),
                "stability_score": stability,
                "coherence_score": coherence
            },
            "attractors": {
                "count": len(self.field.attractors),
                "strongest": max((attr.strength for attr in self.field.attractors.values()), default=0),
                "average_strength": sum(attr.strength for attr in self.field.attractors.values()) / max(len(self.field.attractors), 1)
            },
            "field_parameters": {
                "decay_rate": self.field.decay_rate,
                "boundary_permeability": self.field.boundary_permeability,
                "resonance_bandwidth": self.field.resonance_bandwidth,
                "attractor_threshold": self.field.attractor_threshold
            },
            "history_length": len(self.field.history)
        }
        
        return [TextContent(type="text", text=json.dumps(metrics, indent=2))]
    
    def _calculate_stability(self) -> float:
        """Calculate field stability score"""
        if not self.field.attractors:
            return 0.0
        
        avg_strength = sum(a.strength for a in self.field.attractors.values()) / len(self.field.attractors)
        organization = 0
        
        for pattern_id, strength in self.field.state.items():
            pattern = self.field._get_pattern_by_id(pattern_id)
            best_resonance = max((
                self.field._calculate_resonance(pattern, a.pattern) 
                for a in self.field.attractors.values()
            ), default=0)
            organization += best_resonance * strength
        
        if self.field.state:
            organization /= sum(self.field.state.values())
        
        return min(1.0, (avg_strength * 0.6) + (organization * 0.4))
    
    def _calculate_coherence(self) -> float:
        """Calculate field coherence score"""
        if len(self.field.state) < 2:
            return 1.0
        
        total_resonance = 0
        comparisons = 0
        
        patterns = [(pid, self.field._get_pattern_by_id(pid)) for pid in self.field.state.keys()]
        
        for i, (pid1, pattern1) in enumerate(patterns):
            for pid2, pattern2 in patterns[i+1:]:
                resonance = self.field._calculate_resonance(pattern1, pattern2)
                strength_weight = (self.field.state[pid1] + self.field.state[pid2]) / 2
                total_resonance += resonance * strength_weight
                comparisons += 1
        
        return total_resonance / max(comparisons, 1)

    async def run(self, host: str = "localhost", port: int = 8000):
        """Run the MCP server"""
        logger.info(f"Starting Context Engineering MCP server on {host}:{port}")
        
        # Initialize with some default attractors
        self.field.inject("Context engineering uses biological metaphors for organization", 1.5)
        self.field.inject("Neural fields provide continuous context medium with attractors", 1.5)
        self.field.inject("Protocol shells structure operations for emergence", 1.5)
        
        # Run the server
        from mcp.server.stdio import stdio_server
        async with stdio_server() as (read_stream, write_stream):
            await self.server.run(
                read_stream,
                write_stream,
                InitializationOptions(
                    server_name="context-engineering",
                    server_version="1.0.0",
                    capabilities={}
                )
            )

if __name__ == "__main__":
    server = ContextEngineeringMCP()
    asyncio.run(server.run())
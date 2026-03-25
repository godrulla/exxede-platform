#!/usr/bin/env python3
"""
Example client for the Context Engineering MCP server.

This demonstrates how to connect to and use the Context Engineering MCP
for intelligent context management in your LLM applications.
"""

import asyncio
import json
import logging
from typing import Dict, Any, List
from contextlib import asynccontextmanager

# MCP client imports
from mcp.client.session import ClientSession
from mcp.client.stdio import stdio_client

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("context_client")

class ContextEngineeringClient:
    """Client for interacting with Context Engineering MCP server"""
    
    def __init__(self):
        self.session = None
    
    @asynccontextmanager
    async def connect(self):
        """Connect to the Context Engineering MCP server"""
        try:
            # Start the MCP server as a subprocess
            async with stdio_client() as (read, write):
                async with ClientSession(read, write) as session:
                    self.session = session
                    
                    # Initialize the session
                    await session.initialize()
                    
                    # List available tools
                    tools = await session.list_tools()
                    logger.info(f"Available tools: {[tool.name for tool in tools.tools]}")
                    
                    yield self
        except Exception as e:
            logger.error(f"Failed to connect to MCP server: {e}")
            raise
    
    async def inject_context(self, content: str, importance: float = 1.0, tags: List[str] = None) -> Dict[str, Any]:
        """Inject context into the neural field"""
        if not self.session:
            raise RuntimeError("Not connected to MCP server")
        
        args = {
            "content": content,
            "importance": importance
        }
        if tags:
            args["tags"] = tags
        
        result = await self.session.call_tool("inject_context", args)
        return json.loads(result.content[0].text)
    
    async def retrieve_context(self, query: str, limit: int = 5, include_field_state: bool = True) -> Dict[str, Any]:
        """Retrieve relevant context based on query"""
        if not self.session:
            raise RuntimeError("Not connected to MCP server")
        
        result = await self.session.call_tool("retrieve_context", {
            "query": query,
            "limit": limit,
            "include_field_state": include_field_state
        })
        return json.loads(result.content[0].text)
    
    async def optimize_context(self, target_tokens: int = 800, preserve_attractors: bool = True) -> Dict[str, Any]:
        """Optimize context for token efficiency"""
        if not self.session:
            raise RuntimeError("Not connected to MCP server")
        
        result = await self.session.call_tool("optimize_context", {
            "target_tokens": target_tokens,
            "preserve_attractors": preserve_attractors
        })
        return json.loads(result.content[0].text)
    
    async def create_protocol_shell(self, intent: str, process_steps: List[str], 
                                  input_params: Dict[str, Any] = None, 
                                  output_schema: Dict[str, Any] = None) -> Dict[str, Any]:
        """Create a protocol shell for structured operations"""
        if not self.session:
            raise RuntimeError("Not connected to MCP server")
        
        args = {
            "intent": intent,
            "process_steps": process_steps
        }
        if input_params:
            args["input_params"] = input_params
        if output_schema:
            args["output_schema"] = output_schema
        
        result = await self.session.call_tool("create_protocol_shell", args)
        return json.loads(result.content[0].text)
    
    async def measure_field_state(self) -> Dict[str, Any]:
        """Get current neural field state and metrics"""
        if not self.session:
            raise RuntimeError("Not connected to MCP server")
        
        result = await self.session.call_tool("measure_field_state", {})
        return json.loads(result.content[0].text)

class ConversationContextManager:
    """High-level interface for managing conversation context"""
    
    def __init__(self, client: ContextEngineeringClient):
        self.client = client
        self.conversation_history = []
        self.current_context = {}
    
    async def add_user_message(self, message: str, importance: float = 1.0):
        """Add user message to context with field injection"""
        # Inject into neural field
        result = await self.client.inject_context(
            f"User: {message}", 
            importance=importance, 
            tags=["user_input", "conversation"]
        )
        
        # Add to conversation history
        self.conversation_history.append({
            "role": "user",
            "content": message,
            "timestamp": result.get("timestamp"),
            "atom_id": result.get("atom_id")
        })
        
        return result
    
    async def add_assistant_message(self, message: str, importance: float = 0.8):
        """Add assistant message to context"""
        result = await self.client.inject_context(
            f"Assistant: {message}",
            importance=importance,
            tags=["assistant_response", "conversation"]
        )
        
        self.conversation_history.append({
            "role": "assistant", 
            "content": message,
            "timestamp": result.get("timestamp"),
            "atom_id": result.get("atom_id")
        })
        
        return result
    
    async def get_optimized_context(self, target_tokens: int = 800) -> Dict[str, Any]:
        """Get optimized context for the current conversation"""
        # Retrieve relevant context for the most recent user message
        if self.conversation_history:
            last_user_message = next(
                (msg for msg in reversed(self.conversation_history) if msg["role"] == "user"),
                None
            )
            
            if last_user_message:
                context_data = await self.client.retrieve_context(
                    last_user_message["content"],
                    limit=10,
                    include_field_state=True
                )
                
                # Optimize for token budget
                optimized = await self.client.optimize_context(
                    target_tokens=target_tokens,
                    preserve_attractors=True
                )
                
                return {
                    "conversation_history": self.conversation_history[-5:],  # Last 5 exchanges
                    "relevant_context": context_data,
                    "optimized_patterns": optimized,
                    "field_metrics": await self.client.measure_field_state()
                }
        
        return {"message": "No conversation context available"}
    
    async def create_task_protocol(self, task_description: str) -> Dict[str, Any]:
        """Create a protocol shell for a specific task"""
        # Analyze task to determine steps
        if "write" in task_description.lower() or "create" in task_description.lower():
            steps = [
                "understand_requirements",
                "research_context", 
                "plan_structure",
                "create_content",
                "review_and_refine"
            ]
        elif "analyze" in task_description.lower() or "research" in task_description.lower():
            steps = [
                "gather_information",
                "identify_patterns",
                "evaluate_evidence",
                "synthesize_insights",
                "formulate_conclusions"
            ]
        else:
            steps = [
                "understand_task",
                "break_down_components",
                "execute_systematically",
                "validate_results"
            ]
        
        return await self.client.create_protocol_shell(
            intent=f"Complete task: {task_description}",
            process_steps=steps,
            input_params={"task_description": task_description},
            output_schema={"result": "task_completion", "quality_score": "float"}
        )

# Example usage and demonstrations
async def demonstration():
    """Demonstrate the Context Engineering MCP capabilities"""
    
    print("🧠 Context Engineering MCP Demonstration")
    print("=" * 50)
    
    async with ContextEngineeringClient().connect() as client:
        # Create conversation manager
        conversation = ConversationContextManager(client)
        
        print("\n1. Injecting context about context engineering...")
        await client.inject_context(
            "Context engineering is a framework for optimizing the entire context window, not just prompts",
            importance=1.5,
            tags=["definition", "core_concept"]
        )
        
        await client.inject_context(
            "The biological metaphor progresses from atoms → molecules → cells → organs → neural fields",
            importance=1.4,
            tags=["framework", "biological_metaphor"]
        )
        
        await client.inject_context(
            "Neural fields use attractors and resonance for persistent, coherent context",
            importance=1.3,
            tags=["neural_fields", "technical"]
        )
        
        print("\n2. Measuring initial field state...")
        field_state = await client.measure_field_state()
        print(f"Active patterns: {field_state['field_state']['active_patterns']}")
        print(f"Attractors formed: {field_state['attractors']['count']}")
        print(f"Stability score: {field_state['field_state']['stability_score']:.3f}")
        
        print("\n3. Simulating a conversation...")
        await conversation.add_user_message(
            "How does context engineering differ from prompt engineering?",
            importance=1.2
        )
        
        await conversation.add_assistant_message(
            "Context engineering focuses on optimizing the entire context window, including examples, memory, and field dynamics, while prompt engineering only optimizes the instruction itself.",
            importance=1.0
        )
        
        await conversation.add_user_message(
            "Can you explain neural fields and attractors?",
            importance=1.1
        )
        
        print("\n4. Retrieving relevant context...")
        context = await client.retrieve_context(
            "neural fields attractors", 
            limit=3,
            include_field_state=True
        )
        
        print("Relevant patterns found:")
        for pattern in context.get("field_patterns", []):
            print(f"  - {pattern['pattern'][:60]}... (strength: {pattern['strength']:.3f})")
        
        print(f"\nAttractors: {len(context.get('attractors', {}))}")
        
        print("\n5. Creating a protocol shell...")
        protocol = await client.create_protocol_shell(
            intent="Explain complex technical concepts with examples",
            process_steps=[
                "identify_core_concept",
                "find_relevant_analogies", 
                "provide_concrete_examples",
                "connect_to_user_context"
            ],
            input_params={"concept": "technical_topic", "user_background": "context"},
            output_schema={"explanation": "string", "examples": "array", "confidence": "float"}
        )
        
        print(f"Created protocol: {protocol['id']}")
        print(f"Intent: {protocol['intent']}")
        
        print("\n6. Optimizing context for token efficiency...")
        optimized = await client.optimize_context(
            target_tokens=500,
            preserve_attractors=True
        )
        
        print(f"Token optimization:")
        print(f"  Target: {optimized['target_tokens']} tokens")
        print(f"  Actual: {optimized['actual_tokens']} tokens")
        print(f"  Efficiency: {optimized['optimization_ratio']:.3f}")
        print(f"  Patterns kept: {optimized['patterns_kept']}")
        
        print("\n7. Getting optimized conversation context...")
        conversation_context = await conversation.get_optimized_context(target_tokens=600)
        
        print(f"Conversation turns: {len(conversation_context.get('conversation_history', []))}")
        print(f"Field stability: {conversation_context.get('field_metrics', {}).get('field_state', {}).get('stability_score', 0):.3f}")
        
        print("\n8. Final field state...")
        final_state = await client.measure_field_state()
        print(f"Final patterns: {final_state['field_state']['active_patterns']}")
        print(f"Final attractors: {final_state['attractors']['count']}")
        print(f"Final stability: {final_state['field_state']['stability_score']:.3f}")
        print(f"Field coherence: {final_state['field_state']['coherence_score']:.3f}")

if __name__ == "__main__":
    print("Starting Context Engineering MCP demonstration...")
    asyncio.run(demonstration())
// Inline type definition to bypass import issues
interface LLMConfig {
  provider: string;
  model: string;
  apiKey?: string;
  temperature?: number;
  maxTokens?: number;
}

// Dummy change to force Vite to re-process this file
import { GroqProvider } from './groq';

export class Orchestrator {
  private groqProvider: GroqProvider;

  constructor() {
    this.groqProvider = new GroqProvider();
  }

  async init() {
    // Orchestrator initialization complete - no additional services needed
    return Promise.resolve();
  }

  async routeTask(messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>): Promise<LLMConfig> {
    const lastMessage = messages[messages.length - 1].content;

    // Use Groq to analyze the request and determine the best provider
    const analysisPrompt = `
      Analyze the following user request and determine the best provider for the task.
      The available providers are: Gemini (for code generation), DeepSeek (for general tasks, code review, and documentation), and Groq (for orchestration and fast tasks).

      User request: "${lastMessage}"

      Respond with only the name of the provider in lowercase (e.g., "gemini", "deepseek", or "groq").
    `;

    const providerName = await this.groqProvider.generateResponse({
      messages: [{ role: 'user', content: analysisPrompt }],
      model: 'llama-3.1-8b-instant',
      apiKey: globalThis.process?.env?.GROQ_API_KEY || '',
    });

    const selectedProvider = providerName.trim();

    switch (selectedProvider) {
      case 'gemini':
        return { provider: 'gemini', model: 'gemini-2.5-pro' };
      case 'deepseek':
        return { provider: 'deepseek', model: 'deepseek-chat' };
      default:
        return { provider: 'groq', model: 'llama-3.3-70b-versatile' };
    }
  }
}

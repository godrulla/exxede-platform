import { LLMManager } from '~/lib/providers/manager';
import type { LLMConfig } from '~/lib/providers/interfaces';
import { logDebug, logInfo, logAI } from '~/lib/services/logService';

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  provider?: string;
  model?: string;
  metadata?: {
    responseTime?: number;
    tokenCount?: number;
    cost?: number;
    retryCount?: number;
  };
}

export interface ConversationContext {
  id: string;
  title: string;
  messages: ConversationMessage[];
  createdAt: Date;
  updatedAt: Date;
  provider: string;
  model: string;
  systemPrompt?: string;
  tags: string[];
  metadata: {
    totalTokens: number;
    totalCost: number;
    messageCount: number;
    averageResponseTime: number;
  };
}

export interface ConversationManagerConfig {
  maxContextLength: number;
  autoSummarize: boolean;
  summarizeThreshold: number;
  enableIntelligentRouting: boolean;
  enableAutoSave: boolean;
  autoSaveInterval: number;
}

export class ConversationManager {
  private static instance: ConversationManager;
  private llmManager: LLMManager | null = null;
  private conversations: Map<string, ConversationContext> = new Map();
  private activeConversation: string | null = null;
  private config: ConversationManagerConfig;
  private autoSaveTimer: NodeJS.Timeout | null = null;

  private constructor(config: Partial<ConversationManagerConfig> = {}) {
    this.config = {
      maxContextLength: 4000,
      autoSummarize: true,
      summarizeThreshold: 8000,
      enableIntelligentRouting: true,
      enableAutoSave: true,
      autoSaveInterval: 30000, // 30 seconds
      ...config,
    };

    this.initializeManager();
  }

  static getInstance(config?: Partial<ConversationManagerConfig>): ConversationManager {
    if (!ConversationManager.instance) {
      ConversationManager.instance = new ConversationManager(config);
    }

    return ConversationManager.instance;
  }

  private async initializeManager(): Promise<void> {
    try {
      this.llmManager = await LLMManager.getInstance();

      // Set up auto-save if enabled
      if (this.config.enableAutoSave) {
        this.autoSaveTimer = setInterval(() => {
          this.saveConversations();
        }, this.config.autoSaveInterval);
      }

      logAI('ConversationManager initialized', {
        config: this.config,
        autoSaveEnabled: this.config.enableAutoSave,
      });
    } catch (error) {
      logAI('Failed to initialize ConversationManager', { error });
      throw error;
    }
  }

  // Conversation lifecycle methods
  createConversation(title: string, config: LLMConfig, systemPrompt?: string): ConversationContext {
    const id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const conversation: ConversationContext = {
      id,
      title,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      provider: config.provider,
      model: config.model,
      systemPrompt,
      tags: [],
      metadata: {
        totalTokens: 0,
        totalCost: 0,
        messageCount: 0,
        averageResponseTime: 0,
      },
    };

    // Add system prompt as first message if provided
    if (systemPrompt) {
      conversation.messages.push({
        id: `msg_${Date.now()}`,
        role: 'system',
        content: systemPrompt,
        timestamp: new Date(),
      });
    }

    this.conversations.set(id, conversation);
    this.activeConversation = id;

    logAI('Created new conversation', {
      id,
      title,
      provider: config.provider,
      model: config.model,
    });

    return conversation;
  }

  getConversation(id: string): ConversationContext | undefined {
    return this.conversations.get(id);
  }

  getAllConversations(): ConversationContext[] {
    return Array.from(this.conversations.values()).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
  }

  setActiveConversation(id: string): ConversationContext | null {
    const conversation = this.conversations.get(id);

    if (conversation) {
      this.activeConversation = id;
      return conversation;
    }

    return null;
  }

  getActiveConversation(): ConversationContext | null {
    return this.activeConversation ? this.conversations.get(this.activeConversation) || null : null;
  }

  deleteConversation(id: string): boolean {
    const deleted = this.conversations.delete(id);

    if (deleted && this.activeConversation === id) {
      this.activeConversation = null;
    }

    return deleted;
  }

  // Message management
  async sendMessage(
    content: string,
    conversationId?: string,
    options?: {
      stream?: boolean;
      onStream?: (chunk: string) => void;
      signal?: AbortSignal;
    },
  ): Promise<ConversationMessage> {
    const conversation = conversationId ? this.conversations.get(conversationId) : this.getActiveConversation();

    if (!conversation) {
      throw new Error('No active conversation found');
    }

    if (!this.llmManager) {
      throw new Error('LLM Manager not initialized');
    }

    // Add user message
    const userMessage: ConversationMessage = {
      id: `msg_${Date.now()}_user`,
      role: 'user',
      content,
      timestamp: new Date(),
    };

    conversation.messages.push(userMessage);
    conversation.metadata.messageCount++;

    // Check if we need to summarize the conversation
    if (this.config.autoSummarize && this.shouldSummarize(conversation)) {
      await this.summarizeConversation(conversation);
    }

    // Prepare messages for AI (exclude old messages if context is too long)
    const contextMessages = this.prepareContextMessages(conversation);

    const startTime = Date.now();

    try {
      // Create the config for the current conversation
      const llmConfig: LLMConfig = {
        provider: conversation.provider,
        model: conversation.model,
        temperature: 0.7,
        maxTokens: 4096,
      };

      // Use intelligent routing if enabled
      const response = await this.llmManager.generateResponse(llmConfig, contextMessages, {
        stream: options?.stream,
        onStream: options?.onStream,
        signal: options?.signal,
        useIntelligentRouting: this.config.enableIntelligentRouting,
      });

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      // Create assistant message
      const assistantMessage: ConversationMessage = {
        id: `msg_${Date.now()}_assistant`,
        role: 'assistant',
        content: response,
        timestamp: new Date(),
        provider: conversation.provider,
        model: conversation.model,
        metadata: {
          responseTime,
          tokenCount: this.estimateTokenCount(response),
          cost: this.estimateCost(response, conversation.provider),
        },
      };

      conversation.messages.push(assistantMessage);
      conversation.metadata.messageCount++;
      conversation.metadata.averageResponseTime = (conversation.metadata.averageResponseTime + responseTime) / 2;
      conversation.metadata.totalTokens += assistantMessage.metadata?.tokenCount || 0;
      conversation.metadata.totalCost += assistantMessage.metadata?.cost || 0;
      conversation.updatedAt = new Date();

      logAI('Message sent successfully', {
        conversationId: conversation.id,
        responseTime,
        provider: conversation.provider,
        tokenCount: assistantMessage.metadata?.tokenCount,
      });

      return assistantMessage;
    } catch (error) {
      logAI('Failed to send message', {
        conversationId: conversation.id,
        error,
      });
      throw error;
    }
  }

  private prepareContextMessages(conversation: ConversationContext): ConversationMessage[] {
    const messages = [...conversation.messages];

    // Keep system message if it exists
    const systemMessage = messages.find((m) => m.role === 'system');
    const otherMessages = messages.filter((m) => m.role !== 'system');

    // Estimate context length and trim if necessary
    let contextLength = 0;
    const contextMessages: ConversationMessage[] = [];

    if (systemMessage) {
      contextLength += this.estimateTokenCount(systemMessage.content);
      contextMessages.push(systemMessage);
    }

    // Add messages from most recent, staying within context limit
    for (let i = otherMessages.length - 1; i >= 0; i--) {
      const message = otherMessages[i];
      const messageTokens = this.estimateTokenCount(message.content);

      if (contextLength + messageTokens > this.config.maxContextLength) {
        break;
      }

      contextLength += messageTokens;
      contextMessages.unshift(message);
    }

    return contextMessages;
  }

  private shouldSummarize(conversation: ConversationContext): boolean {
    const totalTokens = conversation.messages.reduce((sum, msg) => sum + this.estimateTokenCount(msg.content), 0);

    return totalTokens > this.config.summarizeThreshold;
  }

  private async summarizeConversation(conversation: ConversationContext): Promise<void> {
    if (!this.llmManager) {
      return;
    }

    try {
      const messagesToSummarize = conversation.messages.slice(0, -10); // Keep last 10 messages
      const messagesText = messagesToSummarize.map((m) => `${m.role}: ${m.content}`).join('\n');

      const summaryPrompt = `Please provide a concise summary of this conversation so far:\n\n${messagesText}`;

      const summaryResponse = await this.llmManager.generateResponse(
        {
          provider: 'deepseek', // Use cost-effective provider for summarization
          model: 'deepseek-chat',
          temperature: 0.3,
          maxTokens: 1000,
        },
        [{ role: 'user', content: summaryPrompt }],
      );

      // Replace old messages with summary
      const summaryMessage: ConversationMessage = {
        id: `msg_${Date.now()}_summary`,
        role: 'system',
        content: `Previous conversation summary: ${summaryResponse}`,
        timestamp: new Date(),
      };

      // Keep system prompt, summary, and last 10 messages
      const systemPrompt = conversation.messages.find(
        (m) => m.role === 'system' && m.content.includes('Previous conversation summary'),
      );
      const recentMessages = conversation.messages.slice(-10);

      conversation.messages = [...(systemPrompt ? [systemPrompt] : []), summaryMessage, ...recentMessages];

      logAI('Conversation summarized', {
        conversationId: conversation.id,
        originalMessageCount: messagesToSummarize.length,
        newMessageCount: conversation.messages.length,
      });
    } catch (error) {
      logAI('Failed to summarize conversation', {
        conversationId: conversation.id,
        error,
      });
    }
  }

  // Utility methods
  private estimateTokenCount(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  private estimateCost(text: string, provider: string): number {
    const tokenCount = this.estimateTokenCount(text);

    // Rough cost estimates per 1000 tokens
    const costPerK: Record<string, number> = {
      anthropic: 0.003,
      openai: 0.03,
      deepseek: 0.0002,
      groq: 0.0001,
      gemini: 0.0001,
    };

    return (tokenCount / 1000) * (costPerK[provider] || 0.001);
  }

  // Conversation search and filtering
  searchConversations(query: string): ConversationContext[] {
    const lowercaseQuery = query.toLowerCase();

    return this.getAllConversations().filter((conversation) => {
      // Search in title
      if (conversation.title.toLowerCase().includes(lowercaseQuery)) {
        return true;
      }

      // Search in messages
      return conversation.messages.some((message) => message.content.toLowerCase().includes(lowercaseQuery));
    });
  }

  filterConversationsByTag(tag: string): ConversationContext[] {
    return this.getAllConversations().filter((conversation) => conversation.tags.includes(tag));
  }

  addTagToConversation(conversationId: string, tag: string): boolean {
    const conversation = this.conversations.get(conversationId);

    if (conversation && !conversation.tags.includes(tag)) {
      conversation.tags.push(tag);
      conversation.updatedAt = new Date();

      return true;
    }

    return false;
  }

  removeTagFromConversation(conversationId: string, tag: string): boolean {
    const conversation = this.conversations.get(conversationId);

    if (conversation) {
      const index = conversation.tags.indexOf(tag);

      if (index > -1) {
        conversation.tags.splice(index, 1);
        conversation.updatedAt = new Date();

        return true;
      }
    }

    return false;
  }

  // Export and import
  exportConversation(conversationId: string): string {
    const conversation = this.conversations.get(conversationId);

    if (!conversation) {
      throw new Error(`Conversation ${conversationId} not found`);
    }

    return JSON.stringify(conversation, null, 2);
  }

  importConversation(data: string): ConversationContext {
    try {
      const conversation = JSON.parse(data) as ConversationContext;

      // Validate and regenerate ID if needed
      if (this.conversations.has(conversation.id)) {
        conversation.id = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }

      // Convert date strings back to Date objects
      conversation.createdAt = new Date(conversation.createdAt);
      conversation.updatedAt = new Date(conversation.updatedAt);
      conversation.messages.forEach((msg) => {
        msg.timestamp = new Date(msg.timestamp);
      });

      this.conversations.set(conversation.id, conversation);

      logAI('Conversation imported', {
        id: conversation.id,
        title: conversation.title,
        messageCount: conversation.messages.length,
      });

      return conversation;
    } catch (error) {
      logAI('Failed to import conversation', { error });
      throw new Error('Invalid conversation data');
    }
  }

  // Persistence
  private async saveConversations(): Promise<void> {
    try {
      const data = {
        conversations: Array.from(this.conversations.entries()),
        activeConversation: this.activeConversation,
        lastSaved: new Date(),
      };

      // Save to localStorage (in a real app, this would be a database)
      localStorage.setItem('exxede_conversations', JSON.stringify(data));

      logAI('Conversations saved to localStorage', {
        count: this.conversations.size,
        activeConversation: this.activeConversation,
      });
    } catch (error) {
      logAI('Failed to save conversations', { error });
    }
  }

  async loadConversations(): Promise<void> {
    try {
      const data = localStorage.getItem('exxede_conversations');

      if (data) {
        const parsed = JSON.parse(data);

        // Restore conversations
        this.conversations.clear();

        for (const [id, conversation] of parsed.conversations) {
          // Convert date strings back to Date objects
          conversation.createdAt = new Date(conversation.createdAt);
          conversation.updatedAt = new Date(conversation.updatedAt);
          conversation.messages.forEach((msg: ConversationMessage) => {
            msg.timestamp = new Date(msg.timestamp);
          });

          this.conversations.set(id, conversation);
        }

        this.activeConversation = parsed.activeConversation;

        logAI('Conversations loaded from localStorage', {
          count: this.conversations.size,
          activeConversation: this.activeConversation,
        });
      }
    } catch (error) {
      logAI('Failed to load conversations', { error });
    }
  }

  // Analytics
  getConversationStats(): {
    totalConversations: number;
    totalMessages: number;
    averageMessagesPerConversation: number;
    totalTokens: number;
    totalCost: number;
    averageResponseTime: number;
    providerUsage: Record<string, number>;
  } {
    const conversations = Array.from(this.conversations.values());

    const stats = {
      totalConversations: conversations.length,
      totalMessages: conversations.reduce((sum, conv) => sum + conv.metadata.messageCount, 0),
      averageMessagesPerConversation: 0,
      totalTokens: conversations.reduce((sum, conv) => sum + conv.metadata.totalTokens, 0),
      totalCost: conversations.reduce((sum, conv) => sum + conv.metadata.totalCost, 0),
      averageResponseTime: 0,
      providerUsage: {} as Record<string, number>,
    };

    stats.averageMessagesPerConversation = stats.totalMessages / stats.totalConversations || 0;
    stats.averageResponseTime =
      conversations.reduce((sum, conv) => sum + conv.metadata.averageResponseTime, 0) / conversations.length || 0;

    // Calculate provider usage
    conversations.forEach((conv) => {
      stats.providerUsage[conv.provider] = (stats.providerUsage[conv.provider] || 0) + 1;
    });

    return stats;
  }

  // Cleanup
  dispose(): void {
    if (this.autoSaveTimer) {
      clearInterval(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }

    // Final save
    this.saveConversations();

    logAI('ConversationManager disposed');
  }
}

// Export singleton instance
export const conversationManager = ConversationManager.getInstance();

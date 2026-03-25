export interface LLMProvider {
  name: string;
  apiKeyRequired: boolean;
  models: string[];
  supportsStreaming: boolean;

  generateResponse(params: {
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
    model: string;
    apiKey?: string;
    stream?: boolean;
    onStream?: (chunk: string) => void;
    signal?: AbortSignal;
  }): Promise<string>;
}

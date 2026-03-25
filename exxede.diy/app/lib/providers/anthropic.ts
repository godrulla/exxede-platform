import { BaseLLMProvider } from './interfaces';

export class AnthropicProvider extends BaseLLMProvider {
  name = 'Anthropic';
  apiKeyRequired = true;
  supportsStreaming = true;
  models = [
    'claude-3-5-sonnet-20241022',
    'claude-3-5-haiku-20241022',
    'claude-3-opus-20240229',
    'claude-3-sonnet-20240229',
    'claude-3-haiku-20240307',
  ];

  async generateResponse(params: {
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
    model: string;
    apiKey?: string;
    stream?: boolean;
    onStream?: (chunk: string) => void;
    signal?: AbortSignal;
  }): Promise<string> {
    this.validateApiKey(params.apiKey);

    const { messages, model, apiKey, stream = false, onStream, signal } = params;

    // Filter out system messages and combine them into system parameter
    const systemMessages = messages.filter((m) => m.role === 'system');
    const conversationMessages = messages.filter((m) => m.role !== 'system');

    const system = systemMessages.length > 0 ? systemMessages.map((m) => m.content).join('\n') : undefined;

    const body = {
      model,
      max_tokens: 4096,
      messages: conversationMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
      ...(system && { system }),
      stream,
    };

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey!,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
        signal,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Anthropic API error: ${response.status} - ${error}`);
      }

      if (stream && onStream) {
        return this.handleStreamResponse(response, onStream);
      } else {
        const data = await response.json();
        return data.content[0]?.text || '';
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request was cancelled');
      }

      throw error;
    }
  }

  private async handleStreamResponse(response: Response, onStream: (chunk: string) => void): Promise<string> {
    const reader = response.body?.getReader();

    if (!reader) {
      throw new Error('No response body');
    }

    const decoder = new TextDecoder();
    let fullResponse = '';

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);

            if (data === '[DONE]') {
              continue;
            }

            try {
              const parsed = JSON.parse(data);

              if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                const text = parsed.delta.text;
                fullResponse += text;
                onStream(text);
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullResponse;
  }
}

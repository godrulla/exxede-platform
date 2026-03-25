import { BaseLLMProvider } from './base';

export class GeminiProvider extends BaseLLMProvider {
  name = 'Gemini';
  apiKeyRequired = true;
  supportsStreaming = true;
  models = ['gemini-2.5-pro', 'gemini-pro'];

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

    const body = {
      contents: messages.map((msg) => ({
        role: msg.role === 'assistant' ? 'model' : msg.role,
        parts: [{ text: msg.content }],
      })),
      generationConfig: {
        maxOutputTokens: 4096,
      },
    };

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?key=${apiKey}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${error}`);
      }

      if (stream && onStream) {
        return this.handleStreamResponse(response, onStream);
      } else {
        const data = await response.json();
        return data.candidates[0]?.content.parts[0].text || '';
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

        /*
         * Gemini streaming responses are not SSE, they are a stream of JSON objects
         * This is a simplified parser, assuming one JSON object per chunk
         */
        try {
          const parsed = JSON.parse(chunk);
          const content = parsed.candidates?.[0]?.content.parts[0].text;

          if (content) {
            fullResponse += content;
            onStream(content);
          }
        } catch (e) {
          // Not a complete JSON object, might need to buffer and parse later
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullResponse;
  }
}

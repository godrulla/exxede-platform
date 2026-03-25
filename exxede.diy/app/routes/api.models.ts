import { json } from '@remix-run/cloudflare';

export async function loader(): Promise<Response> {
  // Mock models response for simplified app
  return json({
    modelList: [
      {
        id: 'gpt-4',
        name: 'GPT-4',
        provider: 'OpenAI',
        description: 'Most capable model for code generation',
      },
    ],
    providers: [
      {
        name: 'OpenAI',
        icon: '🤖',
        staticModels: ['gpt-4', 'gpt-3.5-turbo'],
        getApiKeyLink: 'https://openai.com/api',
        labelForGetApiKey: 'Get OpenAI API Key',
      },
    ],
    defaultProvider: {
      name: 'OpenAI',
      icon: '🤖',
      staticModels: ['gpt-4', 'gpt-3.5-turbo'],
      getApiKeyLink: 'https://openai.com/api',
      labelForGetApiKey: 'Get OpenAI API Key',
    },
  });
}

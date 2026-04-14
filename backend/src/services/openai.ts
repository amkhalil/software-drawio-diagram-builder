import { AzureOpenAI } from 'openai';
import { config } from '../config.js';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | ContentPart[];
};

export type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

let _client: AzureOpenAI | null = null;

function getClient(): AzureOpenAI {
  if (!_client) {
    _client = new AzureOpenAI({
      endpoint: config.azure.endpoint,
      apiKey: config.azure.apiKey,
      apiVersion: config.azure.apiVersion,
    });
  }
  return _client;
}

export async function chatComplete(
  messages: ChatMessage[],
  deployment: 'large' | 'small' = 'large',
  maxTokens = 4096
): Promise<string> {
  const model =
    deployment === 'large'
      ? config.azure.deploymentLarge
      : config.azure.deploymentSmall;

  const response = await getClient().chat.completions.create({
    model,
    messages: messages as any,
    max_completion_tokens: maxTokens,
    temperature: 0.2,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('Empty response from Azure OpenAI');
  return content;
}

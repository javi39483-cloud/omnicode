// Qwen Chat AI Connector
// Integration for chat.qwen.ai API

export { QwenChatClient } from './client';
export { QwenChatConfig, defaultConfig } from './config';
export { QwenChatMessage, QwenChatCompletion, QwenChatRequest, QwenChatError } from './client';
export type { QwenRole, QwenMessage, QwenChoice, QwenUsage, QwenCompletion };
export type { QwenChatCompletionCreateRequest, QwenChatCompletionCreateOptions } from './models';

// Re-export models
export * from './models';

// Client instance factory
export function createQwenClient(config?: Partial<QwenChatConfig>) {
  const mergedConfig = {
    baseUrl: 'https://api.qwen.ai',
    timeout: 30000,
    maxRetries: 3,
    ...config,
  };

  return new (await import('./client')).QwenChatClient(mergedConfig);
}

export default {
  createQwenClient,
  QwenChatClient,
  QwenChatConfig,
  defaultConfig,
};
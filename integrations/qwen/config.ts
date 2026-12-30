// Qwen Chat API Configuration
// Connector configuration for chat.qwen.ai

export interface QwenChatConfig {
  baseUrl: string;
  apiKey: string;
  organization?: string;
  timeout?: number;
  maxRetries?: number;
}

export const defaultConfig: QwenChatConfig = {
  baseUrl: 'https://api.qwen.ai',
  timeout: 30000,
  maxRetries: 3,
};
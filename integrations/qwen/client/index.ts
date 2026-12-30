// Qwen Chat API Client
// Connector for chat.qwen.ai API

import { QwenChatConfig } from '../config';

export interface QwenChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface QwenChatCompletion {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: QwenChatMessage;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface QwenChatRequest {
  model: string;
  messages: QwenChatMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface QwenChatError {
  error: {
    message: string;
    type: string;
    param: any;
    code: string;
  };
}

export class QwenChatClient {
  private baseUrl: string;
  private apiKey: string;
  private organization?: string;

  constructor(config: QwenChatConfig) {
    this.baseUrl = config.baseUrl;
    this.apiKey = config.apiKey;
    this.organization = config.organization;
  }

  async complete(messages: QwenChatMessage[], options?: {
    temperature?: number;
    max_tokens?: number;
    model?: string;
  }): Promise<QwenChatCompletion> {
    const request: QwenChatRequest = {
      model: options?.model || 'qwen-max',
      messages,
      temperature: options?.temperature,
      max_tokens: options?.max_tokens,
    };

    const url = `${this.baseUrl}/v1/chat/completions`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`,
    };

    if (this.organization) {
      headers['OpenAI-Organization'] = this.organization;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error: QwenChatError = await response.json();
      throw new Error(error.error?.message || 'Unknown error from Qwen API');
    }

    return response.json() as Promise<QwenChatCompletion>;
  }

  async checkHealth(): Promise<{ healthy: boolean; latency: number }> {
    const start = Date.now();
    try {
      await this.complete([
        { role: 'system', content: 'Health check' },
        { role: 'user', content: 'Are you healthy?' },
      ]);
      const latency = Date.now() - start;
      return { healthy: true, latency };
    } catch (error) {
      const latency = Date.now() - start;
      return { healthy: false, latency };
    }
  }
}

export default QwenChatClient;
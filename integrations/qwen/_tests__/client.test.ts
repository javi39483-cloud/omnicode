// Qwen Chat Client Tests
// Tests for chat.qwen.ai API connector

import QwenChatClient, {
  QwenChatClient as QwenChatClientInterface,
  QwenChatMessage,
  QwenChatCompletion,
  QwenChatRequest,
  QwenChatError,
} from '../client';
import { defaultConfig } from '../config';

// Mock fetch globally
const mockFetch = (response: any, init?: RequestInit) => {
  return new Promise((resolve) => {
    resolve({
      ok: response.ok !== false,
      status: response.status || 200,
      statusText: response.statusText || 'OK',
      json: () => Promise.resolve(response.jsonBody || {}),
      body: new Blob(),
    } as Response);
  });
};

describe('QwenChatClient', () => {
  let client: QwenChatClientInterface;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    client = new QwenChatClient({
      baseUrl: 'https://api.qwen.ai',
      apiKey: 'test-api-key-12345',
    });
  });

  describe('initialization', () => {
    it('should create client with default config', () => {
      expect(client).toBeDefined();
    });

    it('should accept custom organization', () => {
      const customClient = new QwenChatClient({
        baseUrl: 'https://api.qwen.ai',
        apiKey: 'test-key',
        organization: 'test-org',
      });
      // Organization should be stored
      expect((customClient as any).organization).toBe('test-org');
    });
  });

  describe('complete', () => {
    it('should successfully complete a chat request', async () => {
      // Mock successful response
      ;(global as any).fetch = mockFetch({
        ok: true,
        jsonBody: {
          id: 'chatcmpl-123',
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: 'qwen-max',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant' as QwenRole,
                content: 'Hello! How can I help you?',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 10,
            completion_tokens: 25,
            total_tokens: 35,
          },
        },
      } as any);

      const messages: QwenChatMessage[] = [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Hello!' },
      ];

      const result = await client.complete(messages);
      
      expect(result).toBeDefined();
      expect(result.choices).toBeDefined();
      expect(result.choices[0].message.content).toBe('Hello! How can I help you?');
      expect(result.choices[0].finish_reason).toBe('stop');
      expect(result.usage.total_tokens).toBe(35);
    });

    it('should throw error on failed request', async () => {
      ;(global as any).fetch = mockFetch({
        ok: false,
        jsonBody: {
          error: {
            message: 'Invalid API key',
            type: 'AuthenticationError',
            param: null,
            code: 'invalid_api_key',
          },
        },
      } as any);

      const messages: QwenChatMessage[] = [
        { role: 'user', content: 'Test' },
      ];

      await expect(client.complete(messages)).rejects.toThrow('Invalid API key');
    });

    it('should use custom model when provided', async () => {
      ;(global as any).fetch = mockFetch({
        ok: true,
        jsonBody: {
          id: 'chatcmpl-456',
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: 'qwen-medium',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant' as QwenRole,
                content: 'Custom model response',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 5,
            completion_tokens: 15,
            total_tokens: 20,
          },
        },
      } as any);

      const messages: QwenChatMessage[] = [
        { role: 'user', content: 'Test' },
      ];

      const result = await client.complete(messages, { model: 'qwen-medium' });
      
      expect(result.model).toBe('qwen-medium');
    });
  });

  describe('checkHealth', () => {
    it('should return healthy when API is reachable', async () => {
      ;(global as any).fetch = mockFetch({
        ok: true,
        jsonBody: {
          id: 'chatcmpl-health',
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: 'qwen-max',
          choices: [
            {
              index: 0,
              message: {
                role: 'assistant' as QwenRole,
                content: 'I am healthy!',
              },
              finish_reason: 'stop',
            },
          ],
          usage: {
            prompt_tokens: 2,
            completion_tokens: 3,
            total_tokens: 5,
          },
        },
      } as any);

      const result = await client.checkHealth();
      
      expect(result.healthy).toBe(true);
      expect(result.latency).toBeGreaterThan(0);
    });

    it('should return unhealthy when API fails', async () => {
      ;(global as any).fetch = mockFetch({
        ok: false,
      } as any);

      const result = await client.checkHealth();
      
      expect(result.healthy).toBe(false);
    });
  });
});
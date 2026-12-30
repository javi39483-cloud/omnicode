// Qwen Chat API Models
// Type definitions for chat.qwen.ai API responses

export type QwenRole = 'system' | 'user' | 'assistant';

export interface QwenMessage {
  role: QwenRole;
  content: string;
}

export interface QwenChoice {
  index: number;
  message: QwenMessage;
  finish_reason: 'stop' | 'length' | 'tool_call' | 'function_call' | 'refusal';
}

export interface QwenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface QwenCompletion {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: QwenChoice[];
  usage: QwenUsage;
}

// Request models

export interface QwenChatCompletionCreateRequest {
  model: string;
  messages: QwenMessage[];
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
}

export interface QwenChatCompletionCreateOptions {
  temperature?: number;
  max_tokens?: number;
}
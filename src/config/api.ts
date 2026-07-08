import type { AppSettings } from '@/types';

export const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
] as const;

export type GroqModel = (typeof GROQ_MODELS)[number];

export const AI_SETTINGS: AppSettings = {
  provider: 'groq',
  model: GROQ_MODELS[0],
  temperature: 0.7,
  maxTokens: 4096,
  systemPrompt: 'You are a helpful AI assistant embedded in the browser. Be concise and accurate.',
  theme: 'system',
  fontSize: 14,
  streaming: true,
};

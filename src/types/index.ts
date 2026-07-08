export type ProviderId = 'openrouter' | 'groq' | 'deepseek' | 'gemini' | 'openai';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ConnectionStatus = 'connected' | 'disconnected' | 'streaming' | 'error';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  isStreaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
}

export interface AppSettings {
  provider: ProviderId;
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
  theme: ThemeMode;
  fontSize: number;
  streaming: boolean;
}

export interface WindowState {
  buttonPosition: { x: number; y: number };
  chatPosition: { x: number; y: number };
  chatSize: { width: number; height: number };
  isChatOpen: boolean;
  isMinimized: boolean;
}

export interface StorageData {
  settings: AppSettings;
  conversations: Conversation[];
  activeConversationId: string | null;
  windowState: WindowState;
}

export interface ProviderConfig {
  id: ProviderId;
  name: string;
  baseUrl: string;
  keyUrl: string;
  keyPrefix: string;
  defaultModel: string;
  models: string[];
}

export interface StreamChunk {
  content: string;
  done: boolean;
}

export interface SendMessageOptions {
  messages: ChatMessage[];
  settings: AppSettings;
  apiKey: string;
  signal?: AbortSignal;
  onChunk?: (chunk: StreamChunk) => void;
}

export interface AIProvider {
  readonly id: ProviderId;
  readonly name: string;
  sendMessage(options: SendMessageOptions): Promise<string>;
  streamMessage(options: SendMessageOptions): Promise<string>;
  cancel(): void;
}

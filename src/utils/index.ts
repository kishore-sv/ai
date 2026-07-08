import type { ChatMessage, SendMessageOptions } from '@/types';

const MAX_INPUT_TOKENS = 3000;

function estimateMessagesTokens(messages: ChatMessage[]): number {
  return messages.reduce((sum, m) => sum + estimateTokens(m.content), 0);
}

export function trimMessagesForApi(messages: ChatMessage[]): ChatMessage[] {
  const chatMessages = messages.filter((m) => m.role !== 'system');
  if (chatMessages.length === 0) return [];

  let result = [...chatMessages];

  while (estimateMessagesTokens(result) > MAX_INPUT_TOKENS && result.length > 1) {
    result.shift();
  }

  const lastUser = getLastUserMessage(chatMessages);
  if (lastUser && !result.some((m) => m.id === lastUser.id)) {
    result = [...result.filter((m) => m.id !== lastUser.id), lastUser];
    while (estimateMessagesTokens(result) > MAX_INPUT_TOKENS && result.length > 1) {
      const dropIdx = result.findIndex((m) => m.id !== lastUser.id);
      if (dropIdx < 0) break;
      result.splice(dropIdx, 1);
    }
  }

  return result;
}

export function buildOpenAICompatibleBody(
  options: SendMessageOptions,
  stream: boolean,
): Record<string, unknown> {
  const { messages, settings } = options;
  const trimmed = trimMessagesForApi(messages);
  const apiMessages: Array<{ role: string; content: string }> = [];

  if (settings.systemPrompt.trim()) {
    apiMessages.push({ role: 'system', content: settings.systemPrompt });
  }

  for (const msg of trimmed) {
    apiMessages.push({ role: msg.role, content: msg.content });
  }

  const body: Record<string, unknown> = {
    model: settings.model,
    messages: apiMessages,
    temperature: settings.temperature,
    stream,
  };

  if (settings.maxTokens > 0) {
    body.max_tokens = settings.maxTokens;
  }

  return body;
}

export async function* parseSSEStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') return;

      try {
        const parsed = JSON.parse(data) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) yield content;
      } catch {
        // skip malformed chunks
      }
    }
  }
}

export function extractErrorMessage(status: number, body: string): string {
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string } };
    return parsed.error?.message ?? `API error (${status})`;
  } catch {
    return `API error (${status}): ${body.slice(0, 200)}`;
  }
}

export function validateApiKey(key: string, prefix: string): boolean {
  if (!key.trim()) return false;
  return key.startsWith(prefix) || prefix.length <= 3;
}

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function generateTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\s+/g, ' ');
  return cleaned.length > 40 ? `${cleaned.slice(0, 40)}...` : cleaned || 'New Chat';
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function sanitizeForDisplay(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function getLastUserMessage(messages: ChatMessage[]): ChatMessage | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i]?.role === 'user') return messages[i];
  }
  return undefined;
}

import type { AIProvider, ProviderId, SendMessageOptions } from '@/types';
import { PROVIDER_CONFIGS } from '@/providers/config';
import {
  buildOpenAICompatibleBody,
  extractErrorMessage,
  parseSSEStream,
} from '@/utils';

abstract class BaseOpenAIProvider implements AIProvider {
  abstract readonly id: ProviderId;
  abstract readonly name: string;
  protected abortController: AbortController | null = null;

  protected get config() {
    return PROVIDER_CONFIGS[this.id];
  }

  cancel(): void {
    this.abortController?.abort();
    this.abortController = null;
  }

  protected getHeaders(apiKey: string): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    };
  }

  protected getExtraHeaders(): Record<string, string> {
    return {};
  }

  async sendMessage(options: SendMessageOptions): Promise<string> {
    this.cancel();
    this.abortController = new AbortController();

    const response = await fetch(this.config.baseUrl, {
      method: 'POST',
      headers: { ...this.getHeaders(options.apiKey), ...this.getExtraHeaders() },
      body: JSON.stringify(buildOpenAICompatibleBody(options, false)),
      signal: options.signal ?? this.abortController.signal,
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(extractErrorMessage(response.status, body));
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content ?? '';
  }

  async streamMessage(options: SendMessageOptions): Promise<string> {
    this.cancel();
    this.abortController = new AbortController();

    const response = await fetch(this.config.baseUrl, {
      method: 'POST',
      headers: { ...this.getHeaders(options.apiKey), ...this.getExtraHeaders() },
      body: JSON.stringify(buildOpenAICompatibleBody(options, true)),
      signal: options.signal ?? this.abortController.signal,
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(extractErrorMessage(response.status, body));
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response stream available');

    let fullContent = '';
    for await (const chunk of parseSSEStream(reader)) {
      fullContent += chunk;
      options.onChunk?.({ content: chunk, done: false });
    }
    options.onChunk?.({ content: '', done: true });
    return fullContent;
  }
}

export class GroqProvider extends BaseOpenAIProvider {
  readonly id = 'groq' as const;
  readonly name = 'Groq';
}

export class OpenRouterProvider extends BaseOpenAIProvider {
  readonly id = 'openrouter' as const;
  readonly name = 'OpenRouter';

  protected getExtraHeaders(): Record<string, string> {
    return {
      'HTTP-Referer': 'https://universal-ai-assistant.extension',
      'X-Title': 'Universal AI Browser Assistant',
    };
  }
}

export class OpenAIProvider extends BaseOpenAIProvider {
  readonly id = 'openai' as const;
  readonly name = 'OpenAI';
}

export class DeepSeekProvider extends BaseOpenAIProvider {
  readonly id = 'deepseek' as const;
  readonly name = 'DeepSeek';
}

export class GeminiProvider implements AIProvider {
  readonly id = 'gemini' as const;
  readonly name = 'Google Gemini';
  private abortController: AbortController | null = null;

  cancel(): void {
    this.abortController?.abort();
    this.abortController = null;
  }

  async sendMessage(options: SendMessageOptions): Promise<string> {
    return this.streamMessage({ ...options, onChunk: undefined });
  }

  async streamMessage(options: SendMessageOptions): Promise<string> {
    this.cancel();
    this.abortController = new AbortController();

    const { settings, apiKey, messages } = options;
    const config = PROVIDER_CONFIGS.gemini;
    const url = `${config.baseUrl}/${settings.model}:streamGenerateContent?alt=sse&key=${apiKey}`;

    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const body: Record<string, unknown> = {
      contents,
      generationConfig: {
        temperature: settings.temperature,
        maxOutputTokens: settings.maxTokens,
      },
    };

    if (settings.systemPrompt.trim()) {
      body.systemInstruction = { parts: [{ text: settings.systemPrompt }] };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: options.signal ?? this.abortController.signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(extractErrorMessage(response.status, text));
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response stream available');

    const decoder = new TextDecoder();
    let buffer = '';
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();

        try {
          const parsed = JSON.parse(data) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
          if (text) {
            fullContent += text;
            options.onChunk?.({ content: text, done: false });
          }
        } catch {
          // skip malformed
        }
      }
    }

    options.onChunk?.({ content: '', done: true });
    return fullContent;
  }
}

const providers: Record<ProviderId, AIProvider> = {
  groq: new GroqProvider(),
  openrouter: new OpenRouterProvider(),
  openai: new OpenAIProvider(),
  deepseek: new DeepSeekProvider(),
  gemini: new GeminiProvider(),
};

export function getProvider(id: ProviderId): AIProvider {
  const provider = providers[id];
  if (!provider) throw new Error(`Unknown provider: ${id}`);
  return provider;
}

export function getAllProviders(): AIProvider[] {
  return Object.values(providers);
}

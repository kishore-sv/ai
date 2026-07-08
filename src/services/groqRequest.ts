import { AI_SETTINGS, GROQ_MODELS } from '@/config/api';
import { getGroqApiKeys } from '@/config/keys';
import { getProvider } from '@/providers';
import type { ChatMessage, StreamChunk } from '@/types';
import {
  formatGroqLimitError,
  isOrgLevelLimitError,
  isRetryableError,
} from '@/services/apiFailover';

export interface GroqCallResult {
  result: string;
  modelUsed: string;
}

interface CallGroqWithFallbackOptions {
  messages: ChatMessage[];
  signal?: AbortSignal;
  onChunk?: (chunk: StreamChunk) => void;
  onBeforeAttempt?: () => void;
}

export async function callGroqWithFallback(
  options: CallGroqWithFallbackOptions,
): Promise<GroqCallResult> {
  const keys = getGroqApiKeys();
  const provider = getProvider('groq');
  let lastError: Error | null = null;

  for (const model of GROQ_MODELS) {
    const settings = { ...AI_SETTINGS, model };

    for (const apiKey of keys) {
      options.onBeforeAttempt?.();

      try {
        const streamFn = settings.streaming
          ? provider.streamMessage.bind(provider)
          : provider.sendMessage.bind(provider);

        const result = await streamFn({
          messages: options.messages,
          settings,
          apiKey,
          signal: options.signal,
          onChunk: options.onChunk,
        });

        return { result, modelUsed: model };
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if ((err as Error).name === 'AbortError') throw lastError;
        if (isOrgLevelLimitError(err)) break;
        if (!isRetryableError(err)) throw lastError;
      }
    }
  }

  throw formatGroqLimitError(lastError);
}

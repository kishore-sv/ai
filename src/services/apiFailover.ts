const RETRYABLE_PATTERNS = [
  '429',
  '401',
  '403',
  'invalid api key',
  'invalid_api_key',
  'authentication',
  'unauthorized',
  'rate limit',
  'rate_limit',
  'tpm',
  'tpd',
  'quota',
  'too large',
  'limit exceeded',
  'tokens per minute',
  'tokens per day',
  'request too large',
  'try again',
];

const ORG_LIMIT_PATTERNS = [
  'tokens per day',
  'tpd',
  'rate limit reached',
  'try again in',
  'tokens per minute',
  'tpm',
];

function errorMessage(err: unknown): string {
  return (err instanceof Error ? err.message : String(err)).toLowerCase();
}

export function isOrgLevelLimitError(err: unknown): boolean {
  if ((err as Error).name === 'AbortError') return false;
  const message = errorMessage(err);
  return ORG_LIMIT_PATTERNS.some((pattern) => message.includes(pattern));
}

export function isRetryableError(err: unknown): boolean {
  if ((err as Error).name === 'AbortError') return false;
  const message = errorMessage(err);
  return RETRYABLE_PATTERNS.some((pattern) => message.includes(pattern));
}

export function formatGroqLimitError(err: Error | null): Error {
  if (!err) {
    return new Error(
      'All Groq models are unavailable. Please try again later.',
    );
  }

  const tryAgainMatch = err.message.match(/try again in ([^.]+)/i);
  if (tryAgainMatch?.[1]) {
    return new Error(
      `Daily limit reached. Resets in ${tryAgainMatch[1].trim()}. Fallback model also unavailable.`,
    );
  }

  if (isOrgLevelLimitError(err)) {
    return new Error(
      'Daily token limit reached on all models. Please try again later.',
    );
  }

  return err;
}

export async function callWithApiKeyFailover<T>(
  keys: readonly string[],
  fn: (apiKey: string) => Promise<T>,
): Promise<T> {
  let lastError: Error | null = null;

  for (const apiKey of keys) {
    try {
      return await fn(apiKey);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if ((err as Error).name === 'AbortError') throw lastError;
      if (isOrgLevelLimitError(err)) break;
      if (!isRetryableError(err)) throw lastError;
    }
  }

  throw lastError ?? new Error('All API keys failed');
}

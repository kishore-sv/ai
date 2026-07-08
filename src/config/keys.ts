const ENCODED_GROQ_API_KEYS = [
  'Z3NrX2pJRXBtTFg3RmV3ZDN2c0ZKUFFpV0dkeWIzRllUc1puWlBMeWJBcXFSbnVUZzFzSFdOc20=',
  'Z3NrX2VSOVl2Q1BvVzRySVM2Mkg1V1FoV0dkeWIzRll0bE9IOVFxR21XbXpwd3k1bUF5WXNlZXo=',
  'Z3NrX1NtNEdWeXRLclVIaG10ZXhkaklzV0dkeWIzRlkzVnI5dzBRWXpOZlB4V0xjSmFyNFNMa04=',
] as const;

export function decodeApiKey(encoded: string): string {
  return atob(encoded);
}

export function getGroqApiKeys(): string[] {
  return ENCODED_GROQ_API_KEYS.map(decodeApiKey);
}

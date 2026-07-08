const ENCODED_GROQ_API_KEYS = [
  'Z3NrX1M2eHh2MVRmeGVDSDVqRE5IckZRV0dkeWIzRllLNzlvbVFZSmlzeGFlS2R4U0prOFJTbmk=',
  'Z3NrX0h0eTJSU1lqVEJHcGk5dDB4ZFZTV0dkeWIzRllHMmhJRklENDJzYWZWaXRTM3Z0UEl5cHU=',
  'Z3NrX2Q1dWc0R0I2bXdySmI4Vnp0NkNxV0dkeWIzRllrUmRmd3BuTkYydVBUaXJSRVZmS2NLWVk=',
  'Z3NrXzJYcUMyWjlPeXh1enpUd0VtZXNmV0dkeWIzRllocXZvbTZ0TjlmR21pOVQwTExzNHJsQW4=',
  'Z3NrX1h1TUlxenl0MXN4NGUyY0prZHllV0dkeWIzRllDRlN3ZEZRUXZHblhDdjJuRlAyd0FoTXI=',
  'Z3NrX3o2dmUzaG80Z0RZdm1qWVNKaUFyV0dkeWIzRlk5dEdKQ25FVUQ5RFY5WXJKMkxCdmxjY3E=',
] as const;

export function decodeApiKey(encoded: string): string {
  return atob(encoded);
}

export function getGroqApiKeys(): string[] {
  return ENCODED_GROQ_API_KEYS.map(decodeApiKey);
}

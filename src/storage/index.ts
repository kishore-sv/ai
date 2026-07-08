import type { AppSettings, Conversation, StorageData, WindowState } from '@/types';
import { AI_SETTINGS } from '@/config/api';

export const STORAGE_KEYS = {
  conversations: 'conversations',
  activeConversationId: 'activeConversationId',
  windowState: 'windowState',
} as const;

export const DEFAULT_WINDOW_STATE: WindowState = {
  buttonPosition: { x: 24, y: 24 },
  chatPosition: { x: 24, y: 80 },
  chatSize: { width: 380, height: 520 },
  isChatOpen: false,
  isMinimized: false,
};

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createConversation(title = 'New Chat'): Conversation {
  const now = Date.now();
  return {
    id: generateId(),
    title,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const DEFAULT_STORAGE: Omit<StorageData, 'settings'> & { settings: AppSettings } = {
  settings: AI_SETTINGS,
  conversations: [],
  activeConversationId: null,
  windowState: DEFAULT_WINDOW_STATE,
};

type StorageKey = keyof typeof STORAGE_KEYS;

export async function getFromLocal<K extends StorageKey>(
  key: K,
): Promise<StorageData[K]> {
  const result = await chrome.storage.local.get(key);
  const value = result[key] as StorageData[K] | undefined;
  return value ?? DEFAULT_STORAGE[key];
}

export async function setInLocal<K extends StorageKey>(
  key: K,
  value: StorageData[K],
): Promise<void> {
  await chrome.storage.local.set({ [key]: value });
}

export async function getAllStorage(): Promise<StorageData> {
  const result = await chrome.storage.local.get(Object.values(STORAGE_KEYS));
  return {
    settings: AI_SETTINGS,
    conversations: (result.conversations as Conversation[] | undefined) ?? [],
    activeConversationId:
      (result.activeConversationId as string | null | undefined) ?? null,
    windowState: (result.windowState as WindowState | undefined) ?? DEFAULT_WINDOW_STATE,
  };
}

export async function saveConversations(
  conversations: Conversation[],
): Promise<void> {
  await setInLocal('conversations', conversations);
}

let windowStateTimer: ReturnType<typeof setTimeout> | null = null;

export async function saveWindowState(state: WindowState): Promise<void> {
  await setInLocal('windowState', state);
}

export function saveWindowStateDebounced(state: WindowState, delayMs = 400): void {
  if (windowStateTimer) clearTimeout(windowStateTimer);
  windowStateTimer = setTimeout(() => {
    void saveWindowState(state);
  }, delayMs);
}

export async function updateConversation(
  conversation: Conversation,
): Promise<void> {
  const conversations = await getFromLocal('conversations');
  const index = conversations.findIndex((c) => c.id === conversation.id);
  if (index >= 0) {
    conversations[index] = conversation;
  } else {
    conversations.unshift(conversation);
  }
  await saveConversations(conversations);
}

export async function deleteConversation(id: string): Promise<void> {
  const conversations = await getFromLocal('conversations');
  await saveConversations(conversations.filter((c) => c.id !== id));
}

export function onStorageChange(
  callback: (changes: Partial<Pick<StorageData, StorageKey>>) => void,
): () => void {
  const listener = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string,
  ) => {
    if (areaName !== 'local') return;
    const mapped: Partial<Pick<StorageData, StorageKey>> = {};
    for (const key of Object.keys(changes) as StorageKey[]) {
      if (changes[key]?.newValue !== undefined) {
        (mapped as Record<string, unknown>)[key] = changes[key].newValue;
      }
    }
    if (Object.keys(mapped).length > 0) {
      callback(mapped);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

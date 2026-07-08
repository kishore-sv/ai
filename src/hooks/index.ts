import { useCallback, useEffect, useRef, useState } from 'react';
import type { AppSettings, ConnectionStatus, Conversation } from '@/types';
import { AI_SETTINGS } from '@/config/api';
import { callGroqWithFallback } from '@/services/groqRequest';
import { getAllStorage } from '@/storage';

interface UseSettingsReturn {
  settings: AppSettings;
  connectionStatus: ConnectionStatus;
}

export function useSettings(): UseSettingsReturn {
  return {
    settings: AI_SETTINGS,
    connectionStatus: 'connected',
  };
}

interface UseChatReturn {
  isStreaming: boolean;
  error: string | null;
  conversation: Conversation | null;
  activeModel: string;
  sendMessage: (content: string) => Promise<void>;
  stopGeneration: () => void;
  regenerate: () => Promise<void>;
  clearChat: () => Promise<void>;
  refreshConversation: () => Promise<void>;
}

export function useChat(): UseChatReturn {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [activeModel, setActiveModel] = useState<string>(AI_SETTINGS.model);
  const abortRef = useRef<AbortController | null>(null);

  const refreshConversation = useCallback(async () => {
    const storage = await getAllStorage();
    const conv = storage.conversations.find(
      (c) => c.id === storage.activeConversationId,
    );
    setConversation(conv ?? null);
  }, []);

  useEffect(() => {
    void refreshConversation();
  }, [refreshConversation]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      const {
        getAllStorage: getStorage,
        updateConversation,
        createConversation,
        setInLocal,
      } = await import('@/storage');
      const { generateTitle } = await import('@/utils');

      setError(null);
      setIsStreaming(true);
      abortRef.current = new AbortController();

      const storage = await getStorage();
      let activeConversation = storage.conversations.find(
        (c) => c.id === storage.activeConversationId,
      );

      if (!activeConversation) {
        activeConversation = createConversation();
        await setInLocal('activeConversationId', activeConversation.id);
      }

      const userMessage = {
        id: `${Date.now()}-user`,
        role: 'user' as const,
        content,
        timestamp: Date.now(),
      };

      const assistantMessage = {
        id: `${Date.now()}-assistant`,
        role: 'assistant' as const,
        content: '',
        timestamp: Date.now(),
        isStreaming: true,
      };

      let currentConversation: Conversation = {
        ...activeConversation,
        title:
          activeConversation.messages.length === 0
            ? generateTitle(content)
            : activeConversation.title,
        messages: [...activeConversation.messages, userMessage, assistantMessage],
        updatedAt: Date.now(),
      };

      setConversation(currentConversation);
      await updateConversation(currentConversation);

      const updateAssistantInConversation = (content: string, streaming: boolean) => {
        currentConversation = {
          ...currentConversation,
          messages: currentConversation.messages.map((m) =>
            m.id === assistantMessage.id
              ? { ...assistantMessage, content, isStreaming: streaming }
              : m,
          ),
          updatedAt: Date.now(),
        };
        setConversation({ ...currentConversation });
      };

      try {
        const messagesForApi = currentConversation.messages.filter(
          (m) => m.id !== assistantMessage.id,
        );

        const { result, modelUsed } = await callGroqWithFallback({
          messages: messagesForApi,
          signal: abortRef.current.signal,
          onBeforeAttempt: () => {
            assistantMessage.content = '';
            updateAssistantInConversation('', true);
          },
          onChunk: AI_SETTINGS.streaming
            ? (chunk) => {
                assistantMessage.content += chunk.content;
                updateAssistantInConversation(assistantMessage.content, true);
              }
            : undefined,
        });

        setActiveModel(modelUsed);

        if (!AI_SETTINGS.streaming) {
          assistantMessage.content = result;
        }

        assistantMessage.isStreaming = false;
        updateAssistantInConversation(assistantMessage.content, false);
        await updateConversation(currentConversation);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          const message = err instanceof Error ? err.message : 'Unknown error';
          setError(message);
          assistantMessage.content = `Error: ${message}`;
          assistantMessage.isStreaming = false;
          updateAssistantInConversation(assistantMessage.content, false);
          await updateConversation(currentConversation);
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [],
  );

  const regenerate = useCallback(async () => {
    const { getAllStorage: getStorage, updateConversation } = await import('@/storage');
    const storage = await getStorage();
    const conv = storage.conversations.find(
      (c) => c.id === storage.activeConversationId,
    );
    if (!conv) return;

    const lastUserIdx = [...conv.messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx < 0) return;

    const actualIdx = conv.messages.length - 1 - lastUserIdx;
    const lastUser = conv.messages[actualIdx];
    if (!lastUser) return;

    const trimmed = {
      ...conv,
      messages: conv.messages.slice(0, actualIdx),
    };
    setConversation(trimmed);
    await updateConversation(trimmed);
    await sendMessage(lastUser.content);
  }, [sendMessage]);

  const clearChat = useCallback(async () => {
    stopGeneration();
    setError(null);

    const { getAllStorage: getStorage, updateConversation } = await import('@/storage');
    const storage = await getStorage();
    const conv = storage.conversations.find(
      (c) => c.id === storage.activeConversationId,
    );

    if (!conv || conv.messages.length === 0) return;

    const cleared = {
      ...conv,
      title: 'New Chat',
      messages: [],
      updatedAt: Date.now(),
    };
    setConversation(cleared);
    await updateConversation(cleared);
  }, [stopGeneration]);

  return {
    isStreaming,
    error,
    conversation,
    activeModel,
    sendMessage,
    stopGeneration,
    regenerate,
    clearChat,
    refreshConversation,
  };
}

import { useState, useEffect, useCallback } from 'react';
import { FloatingButton } from '@/components/Button/FloatingButton';
import { ChatWindow } from '@/components/Chat/ChatWindow';
import { useSettings } from '@/hooks';
import { getAllStorage, saveWindowStateDebounced, DEFAULT_WINDOW_STATE } from '@/storage';
import type { WindowState } from '@/types';
import { isExtensionKeyboardEvent } from '@/utils/keyboardIsolation';

export function App() {
  const { settings } = useSettings();
  const [windowState, setWindowState] = useState<WindowState>(DEFAULT_WINDOW_STATE);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    getAllStorage().then((data) => setWindowState(data.windowState));
  }, []);

  useEffect(() => {
    const resolveTheme = () => {
      if (settings.theme === 'dark') return true;
      if (settings.theme === 'light') return false;
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    };
    setIsDark(resolveTheme());

    if (settings.theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => setIsDark(mq.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [settings.theme]);

  const updateWindowState = useCallback(async (partial: Partial<WindowState>) => {
    const storage = await getAllStorage();
    const updated = { ...storage.windowState, ...partial };
    setWindowState(updated);
    saveWindowStateDebounced(updated);
  }, []);

  const toggleChat = useCallback(() => {
    void updateWindowState({ isChatOpen: !windowState.isChatOpen });
  }, [windowState.isChatOpen, updateWindowState]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (isExtensionKeyboardEvent(e)) {
        if (e.key === 'Escape' && windowState.isChatOpen) {
          e.preventDefault();
          void updateWindowState({ isChatOpen: false });
        }
        return;
      }

      if (e.altKey && e.code === 'Space') {
        e.preventDefault();
        toggleChat();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [windowState.isChatOpen, toggleChat, updateWindowState]);

  useEffect(() => {
    const listener = (
      message: { type: string; prompt?: string },
      _sender: chrome.runtime.MessageSender,
      _sendResponse: (response?: unknown) => void,
    ) => {
      if (message.type === 'TOGGLE_CHAT') toggleChat();
      if (message.type === 'OPEN_CHAT') void updateWindowState({ isChatOpen: true });
      if (message.type === 'CLOSE_CHAT') void updateWindowState({ isChatOpen: false });
      if (message.type === 'CONTEXT_MENU_PROMPT' && message.prompt) {
        void updateWindowState({ isChatOpen: true });
        // Prompt will be sent via chat once open - stored temporarily
        sessionStorage.setItem('ai-pending-prompt', message.prompt);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, [toggleChat, updateWindowState]);

  return (
    <>
      <FloatingButton
        onClick={toggleChat}
        isDark={isDark}
        position={windowState.buttonPosition}
        onPositionChange={(pos) => void updateWindowState({ buttonPosition: pos })}
      />
      <ChatWindow
        isOpen={windowState.isChatOpen}
        isDark={isDark}
        windowState={windowState}
        onClose={() => void updateWindowState({ isChatOpen: false })}
        onMinimize={() => void updateWindowState({ isChatOpen: false, isMinimized: true })}
        onSizeChange={(size) => void updateWindowState({ chatSize: size })}
      />
    </>
  );
}

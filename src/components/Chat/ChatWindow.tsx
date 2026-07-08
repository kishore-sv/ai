import { motion, AnimatePresence } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import { ResizableBox } from 'react-resizable';
import type { WindowState } from '@/types';
import { ChatHeader } from '@/components/Header/ChatHeader';
import { Conversation as ConversationView } from '@/components/Message/Conversation';
import { ChatInput } from '@/components/Input/ChatInput';
import { useSettings, useChat } from '@/hooks';
import { getAllStorage, createConversation, setInLocal, saveWindowStateDebounced } from '@/storage';
import { cn } from '@/utils';
import 'react-resizable/css/styles.css';

interface ChatWindowProps {
  isOpen: boolean;
  isDark: boolean;
  windowState: WindowState;
  onClose: () => void;
  onMinimize: () => void;
  onSizeChange: (size: { width: number; height: number }) => void;
}

export function ChatWindow({
  isOpen,
  isDark,
  windowState,
  onClose,
  onMinimize,
  onSizeChange,
}: ChatWindowProps) {
  const { settings } = useSettings();
  const { isStreaming, error, conversation, activeModel, sendMessage, stopGeneration, regenerate, clearChat } =
    useChat();

  const handleNewChat = async () => {
    const conv = createConversation();
    const storage = await getAllStorage();
    await setInLocal('conversations', [conv, ...storage.conversations]);
    await setInLocal('activeConversationId', conv.id);
  };

  const handleResize = (_: unknown, data: { size: { width: number; height: number } }) => {
    onSizeChange(data.size);
    saveWindowStateDebounced({ ...windowState, chatSize: data.size });
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed z-[2147483645]"
        style={{ bottom: windowState.chatPosition.y, right: windowState.chatPosition.x }}
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        <ResizableBox
          width={windowState.chatSize.width}
          height={windowState.chatSize.height}
          minConstraints={[5, 5]}
          onResize={handleResize}
          resizeHandles={['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w']}
          handle={
            <span
              className={cn(
                'absolute left-1 top-1 h-3 w-3 cursor-nw-resize opacity-30 hover:opacity-70',
                isDark ? 'text-white' : 'text-gray-600',
              )}
            >
              ⬖
            </span>
          }
        >
          <div
            className={cn(
              'flex h-full w-full flex-col overflow-hidden rounded-2xl shadow-glass',
              isDark ? 'ai-glass-dark text-white' : 'ai-glass text-gray-900',
            )}
            role="dialog"
            aria-label="AI Chat"
            aria-modal="true"
          >
            <ChatHeader
              model={activeModel}
              provider={settings.provider}
              isStreaming={isStreaming}
              isDark={isDark}
              onNewChat={() => void handleNewChat()}
              onMinimize={onMinimize}
              onClose={onClose}
            />

            {error && (
              <div className="mx-4 mt-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-500">
                {error}
              </div>
            )}
            <ConversationView
              messages={conversation?.messages ?? []}
              isDark={isDark}
              onRegenerate={() => void regenerate()}
            />
            <div
              className={cn(
                'flex justify-end border-t px-3 py-1',
                isDark ? 'border-gray-700/50' : 'border-gray-200/50',
              )}
            >
              <button
                type="button"
                onClick={() => void clearChat()}
                disabled={isStreaming || (conversation?.messages.length ?? 0) === 0}
                className={cn(
                  'flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] transition-colors',
                  isStreaming || (conversation?.messages.length ?? 0) === 0
                    ? isDark
                      ? 'cursor-not-allowed text-gray-600'
                      : 'cursor-not-allowed text-gray-300'
                    : isDark
                      ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200'
                      : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600',
                )}
                aria-label="Clear chat"
              >
                <Trash2 className="h-2.5 w-2.5" />
                Clear chat
              </button>
            </div>
            <ChatInput
              onSend={(msg) => void sendMessage(msg)}
              onStop={stopGeneration}
              isStreaming={isStreaming}
              isDark={isDark}
            />
          </div>
        </ResizableBox>
      </motion.div>
    </AnimatePresence>
  );
}

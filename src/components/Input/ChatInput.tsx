import { useRef, useEffect, useCallback, useState } from 'react';
import { Send, Square } from 'lucide-react';
import { estimateTokens, cn } from '@/utils';
import { stopKeyboardEvent } from '@/utils/keyboardIsolation';

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop?: () => void;
  isStreaming: boolean;
  isDark: boolean;
  disabled?: boolean;
}

export function ChatInput({
  onSend,
  onStop,
  isStreaming,
  isDark,
  disabled,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;

    const stopBubble = (e: Event) => e.stopPropagation();
    el.addEventListener('keydown', stopBubble);
    el.addEventListener('keyup', stopBubble);

    return () => {
      el.removeEventListener('keydown', stopBubble);
      el.removeEventListener('keyup', stopBubble);
    };
  }, []);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled || isStreaming) return;
    onSend(trimmed);
    setValue('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const isolateKeyEvent = (e: React.KeyboardEvent) => {
    stopKeyboardEvent(e.nativeEvent);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    isolateKeyEvent(e);
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const tokenCount = estimateTokens(value);

  return (
    <div
      className={cn(
        'border-t p-3',
        isDark ? 'border-gray-700/50' : 'border-gray-200/50',
      )}
    >
      <div
        className={cn(
          'flex items-end gap-2 rounded-xl border p-2',
          isDark ? 'border-gray-700 bg-gray-800/50' : 'border-gray-200 bg-white/50',
        )}
      >
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onKeyUp={isolateKeyEvent}
          placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
          disabled={disabled}
          rows={1}
          className={cn(
            'flex-1 resize-none bg-transparent text-sm outline-none placeholder:opacity-50',
            isDark ? 'text-gray-100 placeholder:text-gray-500' : 'text-gray-800 placeholder:text-gray-400',
          )}
          aria-label="Chat message input"
        />
        {isStreaming ? (
          <button
            onClick={onStop}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500 text-white hover:bg-red-600"
            aria-label="Stop generation"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!value.trim() || disabled}
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
              value.trim() && !disabled
                ? 'bg-indigo-500 text-white hover:bg-indigo-600'
                : isDark
                  ? 'bg-gray-700 text-gray-500'
                  : 'bg-gray-100 text-gray-400',
            )}
            aria-label="Send message"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {value.length > 0 && (
        <p className={cn('mt-1 text-right text-[10px]', isDark ? 'text-gray-600' : 'text-gray-400')}>
          ~{tokenCount} tokens
        </p>
      )}
    </div>
  );
}

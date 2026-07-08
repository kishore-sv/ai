import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Bot, User, RefreshCw } from 'lucide-react';
import type { ChatMessage } from '@/types';
import { MarkdownRenderer } from '@/components/Markdown/MarkdownRenderer';
import { formatTimestamp, cn } from '@/utils';

interface MessageBubbleProps {
  message: ChatMessage;
  isDark: boolean;
  onRegenerate?: () => void;
  isLast?: boolean;
}

export function MessageBubble({
  message,
  isDark,
  onRegenerate,
  isLast,
}: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      className={cn('flex gap-2', isUser ? 'flex-row-reverse' : 'flex-row')}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
          isUser
            ? 'bg-indigo-500 text-white'
            : isDark
              ? 'bg-gray-700 text-gray-300'
              : 'bg-gray-200 text-gray-600',
        )}
      >
        {isUser ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
      </div>

      <div className={cn('flex max-w-[85%] flex-col gap-1', isUser ? 'items-end' : 'items-start')}>
        <div
          className={cn(
            'rounded-2xl px-3 py-2 text-sm leading-relaxed',
            isUser
              ? 'rounded-tr-sm bg-indigo-500 text-white'
              : isDark
                ? 'rounded-tl-sm bg-gray-800 text-gray-100'
                : 'rounded-tl-sm bg-gray-100 text-gray-800',
          )}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : message.isStreaming && !message.content ? (
            <div className="flex items-center gap-1 py-1">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current opacity-60" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current opacity-60" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current opacity-60" />
            </div>
          ) : (
            <MarkdownRenderer content={message.content} isDark={isDark} />
          )}
        </div>

        <div className="flex items-center gap-2 px-1">
          <span className={cn('text-[10px]', isDark ? 'text-gray-500' : 'text-gray-400')}>
            {formatTimestamp(message.timestamp)}
          </span>
          {!isUser && isLast && onRegenerate && !message.isStreaming && (
            <button
              onClick={onRegenerate}
              className={cn(
                'flex items-center gap-1 text-[10px] hover:text-indigo-500',
                isDark ? 'text-gray-500' : 'text-gray-400',
              )}
              aria-label="Regenerate response"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              Regenerate
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

interface ConversationProps {
  messages: ChatMessage[];
  isDark: boolean;
  onRegenerate?: () => void;
}

export function Conversation({ messages, isDark, onRegenerate }: ConversationProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-full',
            isDark ? 'bg-gray-800' : 'bg-indigo-50',
          )}
        >
          <Bot className={cn('h-6 w-6', isDark ? 'text-indigo-400' : 'text-indigo-500')} />
        </div>
        <div>
          <p className={cn('text-sm font-medium', isDark ? 'text-gray-200' : 'text-gray-700')}>
            How can I help you?
          </p>
          <p className={cn('mt-1 text-xs', isDark ? 'text-gray-500' : 'text-gray-400')}>
            Ask anything about this page or any topic.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-scrollbar flex flex-1 flex-col gap-4 overflow-y-auto p-4">
      {messages.map((msg, idx) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          isDark={isDark}
          isLast={idx === messages.length - 1}
          onRegenerate={msg.role === 'assistant' ? onRegenerate : undefined}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}

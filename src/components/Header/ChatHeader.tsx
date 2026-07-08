import {
  Sparkles,
  Plus,
  Minus,
  X,
  Wifi,
  Loader2,
} from 'lucide-react';
import type { ProviderId } from '@/types';
import { PROVIDER_CONFIGS } from '@/providers/config';
import { cn } from '@/utils';

interface ChatHeaderProps {
  model: string;
  provider: ProviderId;
  isStreaming: boolean;
  isDark: boolean;
  onNewChat: () => void;
  onMinimize: () => void;
  onClose: () => void;
}

export function ChatHeader({
  model,
  provider,
  isStreaming,
  isDark,
  onNewChat,
  onMinimize,
  onClose,
}: ChatHeaderProps) {
  const providerName = PROVIDER_CONFIGS[provider].name;

  return (
    <div
      className={cn(
        'flex items-center justify-between border-b px-4 py-3',
        isDark ? 'border-gray-700/50' : 'border-gray-200/50',
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
          <Sparkles className="h-4 w-4 text-white" />
        </div>
        <div className="min-w-0">
          <p className={cn('text-sm font-semibold leading-tight', isDark ? 'text-white' : 'text-gray-900')}>
            AI Assistant
          </p>
          <div className="flex items-center gap-1.5">
            <span className={cn('truncate text-[10px]', isDark ? 'text-gray-400' : 'text-gray-500')}>
              {providerName} · {model}
            </span>
            {isStreaming ? (
              <Loader2 className="h-3 w-3 animate-spin text-indigo-400" />
            ) : (
              <Wifi className="h-3 w-3 text-green-400" />
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-0.5">
        <HeaderButton onClick={onNewChat} label="New chat" isDark={isDark}>
          <Plus className="h-3.5 w-3.5" />
        </HeaderButton>
        <HeaderButton onClick={onMinimize} label="Minimize" isDark={isDark}>
          <Minus className="h-3.5 w-3.5" />
        </HeaderButton>
        <HeaderButton onClick={onClose} label="Close" isDark={isDark}>
          <X className="h-3.5 w-3.5" />
        </HeaderButton>
      </div>
    </div>
  );
}

function HeaderButton({
  onClick,
  label,
  isDark,
  children,
}: {
  onClick: () => void;
  label: string;
  isDark: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
        isDark
          ? 'text-gray-400 hover:bg-gray-700 hover:text-gray-200'
          : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700',
      )}
    >
      {children}
    </button>
  );
}

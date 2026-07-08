import { useEffect, useState, useCallback } from 'react';
import { Check, Copy } from 'lucide-react';
import { codeToHtml } from 'shiki';
import { cn } from '@/utils';

interface CodeBlockProps {
  code: string;
  language?: string;
  isDark: boolean;
}

export function CodeBlock({ code, language = 'text', isDark }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [html, setHtml] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    codeToHtml(code, {
      lang: language,
      theme: isDark ? 'github-dark' : 'github-light',
    })
      .then(setHtml)
      .catch(() => setHtml(null));
  }, [code, language, isDark]);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [code]);

  const lines = code.split('\n').length;

  return (
    <div
      className={cn(
        'my-2 overflow-hidden rounded-lg border text-sm',
        isDark ? 'border-gray-700 bg-gray-900' : 'border-gray-200 bg-gray-50',
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between px-3 py-1.5 text-xs',
          isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-500',
        )}
      >
        <div className="flex items-center gap-2">
          <span className="font-mono font-medium">{language}</span>
          <span className="opacity-60">{lines} lines</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="rounded px-2 py-0.5 hover:bg-black/10"
            aria-label={collapsed ? 'Expand code' : 'Collapse code'}
          >
            {collapsed ? 'Expand' : 'Collapse'}
          </button>
          <button
            onClick={() => void handleCopy()}
            className="flex items-center gap-1 rounded px-2 py-0.5 hover:bg-black/10"
            aria-label="Copy code"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      {!collapsed && (
        <div className="overflow-x-auto p-3">
          {html ? (
            <div
              className="shiki-code text-xs leading-relaxed"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap break-words">
              {code}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

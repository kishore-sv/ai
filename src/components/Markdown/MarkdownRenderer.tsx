import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CodeBlock } from '@/components/Markdown/CodeBlock';
import { cn } from '@/utils';

interface MarkdownRendererProps {
  content: string;
  isDark: boolean;
}

export function MarkdownRenderer({ content, isDark }: MarkdownRendererProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      className={cn(
        'prose prose-sm max-w-none',
        isDark ? 'prose-invert' : '',
      )}
      components={{
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className ?? '');
          const code = String(children).replace(/\n$/, '');
          const isInline = !match && !code.includes('\n');

          if (isInline) {
            return (
              <code
                className={cn(
                  'rounded px-1 py-0.5 font-mono text-xs',
                  isDark ? 'bg-gray-800 text-indigo-300' : 'bg-gray-100 text-indigo-600',
                )}
                {...props}
              >
                {children}
              </code>
            );
          }

          return (
            <CodeBlock
              code={code}
              language={match?.[1] ?? 'text'}
              isDark={isDark}
            />
          );
        },
        a({ href, children }) {
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-500 hover:underline"
            >
              {children}
            </a>
          );
        },
        table({ children }) {
          return (
            <div className="my-2 overflow-x-auto">
              <table className="min-w-full border-collapse text-xs">{children}</table>
            </div>
          );
        },
        th({ children }) {
          return (
            <th
              className={cn(
                'border px-2 py-1 text-left font-semibold',
                isDark ? 'border-gray-700 bg-gray-800' : 'border-gray-200 bg-gray-50',
              )}
            >
              {children}
            </th>
          );
        },
        td({ children }) {
          return (
            <td
              className={cn(
                'border px-2 py-1',
                isDark ? 'border-gray-700' : 'border-gray-200',
              )}
            >
              {children}
            </td>
          );
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

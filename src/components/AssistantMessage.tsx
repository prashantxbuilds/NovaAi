import { isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { IconCheck, IconCopy, IconRefresh, IconThumbDown, IconThumbUp } from '@tabler/icons-react';
import type { ChatMessage, MessageFeedback, ResolvedTheme } from '../types/chat';
import { CodeBlock } from './CodeBlock';

interface AssistantMessageProps {
  message: ChatMessage;
  resolvedTheme: ResolvedTheme;
  onRegenerate: (messageId: string) => void;
  onFeedback: (messageId: string, feedback: MessageFeedback) => void;
  canRegenerate?: boolean;
}

interface CodeElementProps {
  className?: string;
  children?: ReactNode;
}

export function createMarkdownComponents(resolvedTheme: ResolvedTheme): Components {
  return {
    p: ({ children }) => (
      <p className="font-body text-body-md leading-relaxed text-light-text dark:text-dark-text text-pretty break-words min-w-0">
        {children}
      </p>
    ),
    h1: ({ children }) => (
      <h2 className="font-headline text-headline-lg text-light-text dark:text-dark-text mt-xs break-words min-w-0">
        {children}
      </h2>
    ),
    h2: ({ children }) => (
      <h3 className="font-headline text-headline-md text-light-text dark:text-dark-text mt-xs break-words min-w-0">
        {children}
      </h3>
    ),
    h3: ({ children }) => (
      <h4 className="font-title text-title-md text-light-text dark:text-dark-text mt-xs break-words min-w-0">
        {children}
      </h4>
    ),
    ul: ({ children }) => (
      <ul className="list-disc pl-lg flex flex-col gap-xs font-body text-body-md leading-relaxed text-light-text dark:text-dark-text min-w-0">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="list-decimal pl-lg flex flex-col gap-xs font-body text-body-md leading-relaxed text-light-text dark:text-dark-text min-w-0">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="text-pretty break-words min-w-0">{children}</li>,
    strong: ({ children }) => (
      <strong className="font-medium text-light-text dark:text-dark-text">{children}</strong>
    ),
    blockquote: ({ children }) => (
      <blockquote className="border-l-2 border-light-border dark:border-dark-border pl-md font-body text-body-md text-light-muted dark:text-dark-muted italic break-words min-w-0">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="border-light-border dark:border-dark-border my-xs" />,
    a: ({ href, children }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2 text-light-text dark:text-dark-text hover:opacity-80 break-words"
      >
        {children}
      </a>
    ),
    table: ({ children }) => (
      <div className="w-full max-w-full min-w-0 overflow-x-auto rounded-lg border border-light-border dark:border-dark-border">
        <table className="w-full border-collapse text-left font-body text-body-md">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border">
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th className="px-sm sm:px-md py-sm font-label text-label-sm text-light-text dark:text-dark-text whitespace-nowrap">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-sm sm:px-md py-sm border-t border-light-border dark:border-dark-border text-light-text dark:text-dark-text">
        {children}
      </td>
    ),
    pre: ({ children }) => {
      if (isValidElement(children)) {
        const child = children as ReactElement<CodeElementProps>;
        const className = child.props?.className ?? '';
        const match = /language-([\w-]+)/.exec(className);
        const language = match ? match[1] : 'text';
        const rawCode = String(child.props?.children ?? '');
        return <CodeBlock code={rawCode} language={language} resolvedTheme={resolvedTheme} />;
      }
      return <CodeBlock code={String(children ?? '')} language="text" resolvedTheme={resolvedTheme} />;
    },
    code: ({ children }) => (
      <code className="px-1.5 py-0.5 rounded-xs bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-code text-code-md text-light-text dark:text-dark-text break-words">
        {children}
      </code>
    ),
  };
}

export function AssistantMessage({
  message,
  resolvedTheme,
  onRegenerate,
  onFeedback,
  canRegenerate = true,
}: AssistantMessageProps) {
  const [copiedReply, setCopiedReply] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
    } catch {
      // Fallback ignored if clipboard unavailable
    }
    setCopiedReply(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopiedReply(false);
    }, 1600);
  };

  const toggleFeedback = (next: 'like' | 'dislike') => {
    onFeedback(message.id, message.feedback === next ? null : next);
  };

  return (
    <article className="flex flex-col gap-md min-w-0 w-full">
      <div className="flex flex-col gap-md min-w-0 w-full break-words">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={createMarkdownComponents(resolvedTheme)}
        >
          {message.content}
        </ReactMarkdown>
      </div>

      {/* Action Icons */}
      <div className="flex items-center gap-xs">
        <button
          type="button"
          onClick={handleCopyReply}
          aria-label={copiedReply ? 'Reply copied' : 'Copy reply'}
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
        >
          {copiedReply ? (
            <IconCheck
              size={16}
              stroke={1.75}
              className="text-light-green dark:text-dark-green"
              aria-hidden="true"
            />
          ) : (
            <IconCopy size={16} stroke={1.75} aria-hidden="true" />
          )}
        </button>

        {canRegenerate && (
          <button
            type="button"
            onClick={() => onRegenerate(message.id)}
            aria-label="Regenerate"
            className="inline-flex items-center justify-center w-8 h-8 rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconRefresh size={16} stroke={1.75} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleFeedback('like')}
          aria-label="Like"
          aria-pressed={message.feedback === 'like'}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-light-surface dark:hover:bg-dark-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
            message.feedback === 'like'
              ? 'text-light-green dark:text-dark-green'
              : 'text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text'
          }`}
        >
          <IconThumbUp size={16} stroke={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => toggleFeedback('dislike')}
          aria-label="Dislike"
          aria-pressed={message.feedback === 'dislike'}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-md hover:bg-light-surface dark:hover:bg-dark-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
            message.feedback === 'dislike'
              ? 'text-light-red dark:text-dark-red'
              : 'text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text'
          }`}
        >
          <IconThumbDown size={16} stroke={1.75} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

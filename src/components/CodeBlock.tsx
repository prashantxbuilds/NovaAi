import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconCopy } from '@tabler/icons-react';
import type { ResolvedTheme } from '../types/chat';
import { HighlightedCode } from './HighlightedCode';

interface CodeBlockProps {
  code: string;
  language?: string;
  resolvedTheme: ResolvedTheme;
}

export function CodeBlock({ code, language, resolvedTheme }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const cleanCode = code.replace(/\n$/, '');
    try {
      await navigator.clipboard.writeText(cleanCode);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = cleanCode;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 1600);
  };

  const displayLanguage = language?.trim() || 'text';

  return (
    <div className="w-full max-w-full min-w-0 rounded-lg border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-surface overflow-hidden">
      <div className="flex items-center justify-between gap-sm px-sm sm:px-md py-sm bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border">
        <span className="font-code text-label-sm text-light-text dark:text-dark-text truncate">
          {displayLanguage}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Copied to clipboard' : `Copy ${displayLanguage} code`}
          className="inline-flex items-center gap-xs text-label-sm text-light-text dark:text-dark-text hover:opacity-80 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green rounded-xs"
        >
          {copied ? (
            <>
              <IconCheck
                size={15}
                stroke={1.75}
                className="text-light-green dark:text-dark-green"
                aria-hidden="true"
              />
              <span className="font-label text-label-sm text-light-green dark:text-dark-green">
                Copied
              </span>
            </>
          ) : (
            <>
              <IconCopy size={15} stroke={1.75} aria-hidden="true" />
              <span className="font-label text-label-sm">Copy code</span>
            </>
          )}
        </button>
      </div>

      <HighlightedCode code={code} language={displayLanguage} resolvedTheme={resolvedTheme} />
    </div>
  );
}

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { ResolvedTheme } from '../types/chat';
import { createMarkdownComponents } from './AssistantMessage';

interface StreamingStateProps {
  content: string;
  resolvedTheme: ResolvedTheme;
}

function closeOpenCodeFence(markdown: string): string {
  const fenceMatches = markdown.match(/^```/gm);
  if (fenceMatches && fenceMatches.length % 2 === 1) {
    return `${markdown}\n\`\`\``;
  }
  return markdown;
}

export function StreamingState({ content, resolvedTheme }: StreamingStateProps) {
  const safeContent = closeOpenCodeFence(content);
  const hasRichBlocks = /```|^#|\n- |\n\d+\. |\|.*\|/m.test(content);

  if (!hasRichBlocks) {
    return (
      <article aria-live="polite" className="flex flex-col gap-sm min-w-0 w-full">
        <p className="font-body text-body-md leading-relaxed text-light-text dark:text-dark-text text-pretty break-words min-w-0">
          {content}
          <span
            aria-hidden="true"
            className="inline-block w-2 h-4 ml-1 align-middle bg-light-green dark:bg-dark-green cursor-blink"
          />
        </p>
      </article>
    );
  }

  return (
    <article aria-live="polite" className="flex flex-col gap-md min-w-0 w-full">
      <div className="flex flex-col gap-md min-w-0 w-full break-words">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={createMarkdownComponents(resolvedTheme)}
        >
          {safeContent}
        </ReactMarkdown>
      </div>
      <div className="flex items-center">
        <span
          aria-hidden="true"
          className="inline-block w-2 h-4 bg-light-green dark:bg-dark-green cursor-blink"
        />
      </div>
    </article>
  );
}

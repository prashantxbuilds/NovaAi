import { Highlight, type PrismTheme } from 'prism-react-renderer';
import type { ResolvedTheme } from '../types/chat';

interface HighlightedCodeProps {
  code: string;
  language?: string;
  resolvedTheme: ResolvedTheme;
}

const LIGHT_NOVA_THEME: PrismTheme = {
  plain: {
    color: '#0A0A0A',
    backgroundColor: 'transparent',
  },
  styles: [
    {
      types: ['keyword', 'boolean', 'function', 'class-name', 'tag', 'important'],
      style: { color: '#0A0A0A', fontWeight: '500' },
    },
    {
      types: ['string', 'char', 'attr-value', 'builtin', 'type', 'number', 'constant', 'comment', 'prolog', 'doctype', 'cdata'],
      style: { color: '#71717A' },
    },
    {
      types: ['comment'],
      style: { fontStyle: 'italic' },
    },
    {
      types: ['operator', 'punctuation'],
      style: { color: '#0A0A0A' },
    },
    {
      types: ['inserted'],
      style: { color: '#16A34A' },
    },
    {
      types: ['deleted'],
      style: { color: '#DC2626' },
    },
  ],
};

const DARK_NUVO_THEME: PrismTheme = {
  plain: {
    color: '#FAFAFA',
    backgroundColor: 'transparent',
  },
  styles: [
    {
      types: ['keyword', 'boolean', 'function', 'class-name', 'tag', 'important'],
      style: { color: '#FAFAFA', fontWeight: '500' },
    },
    {
      types: ['string', 'char', 'attr-value', 'builtin', 'type', 'number', 'constant', 'comment', 'prolog', 'doctype', 'cdata'],
      style: { color: '#A1A1AA' },
    },
    {
      types: ['comment'],
      style: { fontStyle: 'italic' },
    },
    {
      types: ['operator', 'punctuation'],
      style: { color: '#FAFAFA' },
    },
    {
      types: ['inserted'],
      style: { color: '#4ADE80' },
    },
    {
      types: ['deleted'],
      style: { color: '#F87171' },
    },
  ],
};

function normalizeLanguage(lang?: string): string {
  if (!lang) return 'text';
  const cleaned = lang.toLowerCase().trim();
  const aliases: Record<string, string> = {
    ts: 'typescript',
    tsx: 'tsx',
    js: 'javascript',
    jsx: 'jsx',
    sh: 'bash',
    shell: 'bash',
    md: 'markdown',
    py: 'python',
    yml: 'yaml',
  };
  return aliases[cleaned] ?? cleaned;
}

export function HighlightedCode({ code, language, resolvedTheme }: HighlightedCodeProps) {
  const theme = resolvedTheme === 'dark' ? DARK_NUVO_THEME : LIGHT_NOVA_THEME;
  const trimmedCode = code.replace(/\n$/, '');

  return (
    <Highlight theme={theme} code={trimmedCode} language={normalizeLanguage(language)}>
      {({ tokens, getLineProps, getTokenProps }) => (
        <pre className="p-sm sm:p-md max-w-full overflow-x-auto font-code text-code-md leading-relaxed text-light-text dark:text-dark-text">
          <code>
            {tokens.map((line, i) => {
              const lineProps = getLineProps({ line });
              return (
                <div key={i} {...lineProps}>
                  {line.map((token, key) => {
                    const tokenProps = getTokenProps({ token });
                    return <span key={key} {...tokenProps} />;
                  })}
                </div>
              );
            })}
          </code>
        </pre>
      )}
    </Highlight>
  );
}

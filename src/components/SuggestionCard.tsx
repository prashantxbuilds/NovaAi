import { IconBulb, IconCode, IconNotes, IconSparkles } from '@tabler/icons-react';
import type { SuggestionIconKey, SuggestionItem } from '../types/chat';

interface SuggestionCardProps {
  suggestion: SuggestionItem;
  delayIndex: number;
  onSelect: (prompt: string) => void;
}

const DELAY_CLASSES = ['delay-1', 'delay-2', 'delay-3', 'delay-4'];

function renderSuggestionIcon(icon: SuggestionIconKey) {
  const commonProps = {
    size: 18,
    stroke: 1.75,
    className: 'text-light-text dark:text-dark-text shrink-0',
    'aria-hidden': true as const,
  };

  switch (icon) {
    case 'code':
      return <IconCode {...commonProps} />;
    case 'notes':
      return <IconNotes {...commonProps} />;
    case 'bulb':
      return <IconBulb {...commonProps} />;
    case 'sparkles':
      return <IconSparkles {...commonProps} />;
  }
}

export function SuggestionCard({ suggestion, delayIndex, onSelect }: SuggestionCardProps) {
  const delayClass = DELAY_CLASSES[delayIndex % DELAY_CLASSES.length];

  return (
    <button
      type="button"
      onClick={() => onSelect(suggestion.description)}
      className={`h-full animate-fade-up ${delayClass} text-left p-md rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border hover:border-light-muted dark:hover:border-dark-muted transition-transform duration-state-change active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green`}
    >
      <div className="flex items-center gap-sm mb-xs">
        {renderSuggestionIcon(suggestion.icon)}
        <span className="font-title text-title-md text-light-text dark:text-dark-text">
          {suggestion.title}
        </span>
      </div>
      <p className="font-label text-label-sm text-light-muted dark:text-dark-muted">
        {suggestion.description}
      </p>
    </button>
  );
}

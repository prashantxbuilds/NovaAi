import type { SuggestionItem } from '../types/chat';
import { SuggestionCard } from './SuggestionCard';

interface EmptyStateProps {
  userName: string;
  greetByName?: boolean;
  suggestions: SuggestionItem[];
  onSelectSuggestion: (prompt: string) => void;
}

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function EmptyState({
  userName,
  greetByName = true,
  suggestions,
  onSelectSuggestion,
}: EmptyStateProps) {
  const firstName = userName.trim().split(/\s+/)[0] || 'there';
  const greeting = getTimeOfDayGreeting();

  return (
    <section aria-label="Start a new conversation" className="my-auto flex flex-col gap-lg">
      <div className="animate-fade-up">
        <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-text text-balance">
          {greetByName ? `${greeting}, ${firstName}` : greeting}
        </h1>
        <p className="font-body text-body-md text-light-muted mt-xs">
          How can I help you think through something today?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-md items-stretch">
        {suggestions.map((suggestion, index) => (
          <SuggestionCard
            key={suggestion.id}
            suggestion={suggestion}
            delayIndex={index}
            onSelect={onSelectSuggestion}
          />
        ))}
      </div>
    </section>
  );
}

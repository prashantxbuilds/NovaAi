import { IconAlertCircle, IconRefresh } from '@tabler/icons-react';

interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export function ErrorState({
  message = 'Could not generate a response. Check your connection and try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <article
      role="alert"
      className="p-md rounded-lg border border-light-red dark:border-dark-red bg-light-bg dark:bg-dark-surface flex flex-wrap sm:flex-nowrap items-center justify-between gap-sm sm:gap-md"
    >
      <div className="flex items-center gap-sm min-w-0">
        <IconAlertCircle
          size={18}
          stroke={1.75}
          className="text-light-red dark:text-dark-red shrink-0"
          aria-hidden="true"
        />
        <span className="font-body text-body-md text-light-red dark:text-dark-red">
          {message}
        </span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 inline-flex items-center gap-xs px-sm py-xs rounded-md border border-light-border dark:border-dark-border text-label-sm text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
      >
        <IconRefresh size={14} stroke={1.75} aria-hidden="true" />
        <span className="font-label text-label-sm">Retry</span>
      </button>
    </article>
  );
}

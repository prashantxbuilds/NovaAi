import { IconWifiOff } from '@tabler/icons-react';

interface OfflineBannerProps {
  onRetry: () => void;
}

export function OfflineBanner({ onRetry }: OfflineBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="shrink-0 px-md md:px-lg py-sm bg-light-surface dark:bg-dark-surface border-b border-light-border dark:border-dark-border flex items-center justify-center gap-md flex-wrap"
    >
      <IconWifiOff
        size={16}
        stroke={1.75}
        className="text-light-red dark:text-dark-red shrink-0"
        aria-hidden="true"
      />
      <span className="font-label text-label-sm text-light-text dark:text-dark-text">
        You are offline. Reconnect to send messages.
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="font-label text-label-sm text-light-text dark:text-dark-text underline underline-offset-2 hover:opacity-80 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green rounded-xs"
      >
        Retry
      </button>
    </div>
  );
}

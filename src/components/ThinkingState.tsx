export function ThinkingState() {
  return (
    <article
      aria-label="Generating response"
      aria-live="polite"
      className="flex flex-col gap-md"
    >
      <div className="flex items-center gap-1.5 py-xs">
        <span className="w-2 h-2 rounded-full bg-light-green dark:bg-dark-green dot-bounce-1" />
        <span className="w-2 h-2 rounded-full bg-light-green dark:bg-dark-green dot-bounce-2" />
        <span className="w-2 h-2 rounded-full bg-light-green dark:bg-dark-green dot-bounce-3" />
      </div>
      <div className="flex flex-col gap-sm" aria-hidden="true">
        <div className="h-3.5 w-full rounded-md bg-light-surface dark:bg-dark-surface" />
        <div className="h-3.5 w-5/6 rounded-md bg-light-surface dark:bg-dark-surface" />
        <div className="h-3.5 w-2/3 rounded-md bg-light-surface dark:bg-dark-surface" />
      </div>
    </article>
  );
}

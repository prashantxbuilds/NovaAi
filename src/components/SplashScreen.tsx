import { useEffect, useState } from 'react';
import { NovaLogo } from './NovaLogo';

interface SplashScreenProps {
  onComplete: () => void;
  durationMs?: number;
}

const BRAND_LETTERS = ['N', 'o', 'v', 'a'];

export function SplashScreen({ onComplete, durationMs = 2300 }: SplashScreenProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const exitStart = Math.max(0, durationMs - 320);
    const exitTimer = window.setTimeout(() => setIsExiting(true), exitStart);
    const doneTimer = window.setTimeout(onComplete, durationMs);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, durationMs]);

  return (
    <main
      aria-label="Loading Nova"
      className={`relative h-dvh w-full overflow-hidden flex flex-col items-center justify-center bg-light-bg text-light-text px-lg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] select-none transition-all duration-300 ${
        isExiting ? 'opacity-0 scale-[1.03]' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Ambient Aura & Expanding Kinetic Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="w-[320px] h-[320px] rounded-full bg-gradient-to-tr from-sky-400/15 via-emerald-400/15 to-violet-400/15 blur-3xl animate-float-a" />
        <div className="absolute w-36 h-36 rounded-full border border-emerald-500/25 animate-splash-ring" />
        <div
          className="absolute w-36 h-36 rounded-full border border-sky-500/20 animate-splash-ring"
          style={{ animationDelay: '750ms' }}
        />
      </div>

      <div className="relative z-10 flex flex-col items-center gap-lg text-center">
        {/* Bouncing Emblem with Dual Orbiting Sparks */}
        <div className="relative flex items-center justify-center w-32 h-32">
          {/* Outer orbit track */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-dashed border-light-border/90 animate-splash-orbit"
          >
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-emerald-400 shadow-xs" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-sky-400" />
          </div>

          {/* Inner counter-orbit track */}
          <div
            aria-hidden="true"
            className="absolute inset-3.5 rounded-full border border-light-border/60 animate-splash-orbit-reverse"
          >
            <span className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-violet-400" />
          </div>

          {/* Spring Drop + Bounce Logo */}
          <div className="animate-splash-logo drop-shadow-md">
            <NovaLogo size="xl" />
          </div>
        </div>

        {/* Staggered Bouncing Letter-by-Letter Reveal */}
        <div className="flex flex-col items-center gap-xs">
          <h1
            aria-label="Nova"
            className="font-display text-[2.5rem] md:text-[3rem] leading-none tracking-tight text-light-text flex items-center"
          >
            {BRAND_LETTERS.map((letter, index) => (
              <span
                key={letter}
                className="animate-splash-letter"
                style={{ animationDelay: `${260 + index * 75}ms` }}
              >
                {letter}
              </span>
            ))}
          </h1>
          <p
            className="font-reply text-reply-lg text-light-muted animate-fade-up"
            style={{ animationDelay: '620ms' }}
          >
            Think clearly, write faster.
          </p>
        </div>

        {/* Smooth Kinetic Progress Bar */}
        <div
          className="w-44 flex flex-col items-center gap-2 mt-xs animate-fade-up"
          style={{ animationDelay: '740ms' }}
          role="status"
          aria-live="polite"
        >
          <span className="sr-only">Entering Nova workspace</span>
          <div className="w-full h-1.5 rounded-full bg-light-surface border border-light-border overflow-hidden">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-sky-500 via-emerald-500 to-violet-500 animate-splash-progress" />
          </div>
        </div>
      </div>
    </main>
  );
}

import { IconArrowRight } from '@tabler/icons-react';
import { NovaLogo } from './NovaLogo';

interface WelcomeModalProps {
  isOpen: boolean;
  userName?: string;
  onContinue: () => void;
}

export function WelcomeModal({ isOpen, userName, onContinue }: WelcomeModalProps) {
  if (!isOpen) return null;

  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-md bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
    >
      <div className="w-full max-w-[440px] rounded-xl bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-lg p-lg flex flex-col gap-md animate-fade-up">
        <div className="flex items-center gap-sm">
          <NovaLogo size="md" />
          <h2
            id="welcome-modal-title"
            className="font-headline text-headline-lg text-light-text dark:text-dark-text"
          >
            {firstName ? `Welcome to Nova, ${firstName}` : 'Welcome to Nova'}
          </h2>
        </div>

        <p className="font-body text-body-md text-light-muted dark:text-dark-muted leading-relaxed">
          Nova is your calm, focused AI assistant built for writing, coding, problem-solving, and
          hands-free voice conversations. Start a fresh chat anytime, organize your work into
          Projects with custom instructions, and save useful code or prompts to your Library for
          quick reuse.
        </p>

        <div className="pt-xs flex justify-end">
          <button
            type="button"
            onClick={onContinue}
            className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center gap-xs px-lg py-sm rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 active:scale-[0.98] transition-all duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <span>Continue</span>
            <IconArrowRight size={16} stroke={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

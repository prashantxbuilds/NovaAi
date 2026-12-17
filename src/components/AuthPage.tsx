import { useState, type FormEvent } from 'react';
import {
  IconAlertCircle,
  IconArrowRight,
  IconCheck,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMail,
  IconMessageCircle,
  IconUser,
  IconWaveform,
} from '@tabler/icons-react';
import { NovaLogo } from './NovaLogo';

export type AuthFormMode = 'login' | 'signup';

interface AuthPageProps {
  mode: AuthFormMode;
  onChangeMode: (mode: AuthFormMode) => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignUp: (name: string, email: string, password: string) => Promise<void>;
}

export function AuthPage({
  mode,
  onChangeMode,
  onLogin,
  onSignUp,
}: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignUp = mode === 'signup';
  const hasMinLength = password.length >= 8;

  const switchMode = (nextMode: AuthFormMode) => {
    setError(null);
    setPassword('');
    onChangeMode(nextMode);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (isSignUp && trimmedName.length < 2) {
      setError('Enter your full name.');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter a valid email address.');
      return;
    }

    if (isSignUp) {
      if (!hasMinLength) {
        setError('Password must be at least 8 characters.');
        return;
      }
    } else if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (isSignUp) {
        await onSignUp(trimmedName, trimmedEmail, password);
      } else {
        await onLogin(trimmedEmail, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-dvh w-full overflow-x-hidden overflow-y-auto flex items-center justify-center bg-[#FAFAFF] dark:bg-[#09090F] text-light-text px-sm sm:px-md py-md sm:py-lg pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      {/* Colorful Moving Objects Background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {/* Soft colorful drifting aura orbs */}
        <div className="absolute -top-24 -left-20 w-[380px] h-[380px] rounded-full bg-gradient-to-br from-sky-400/35 via-indigo-400/25 to-transparent blur-3xl animate-float-a" />
        <div className="absolute -bottom-28 -right-20 w-[420px] h-[420px] rounded-full bg-gradient-to-tl from-emerald-400/35 via-teal-300/25 to-transparent blur-3xl animate-float-b" />
        <div className="absolute top-1/3 right-1/4 w-[300px] h-[300px] rounded-full bg-gradient-to-tr from-rose-400/25 via-amber-300/25 to-transparent blur-3xl animate-float-c" />
        <div
          className="absolute bottom-1/4 left-1/5 w-[260px] h-[260px] rounded-full bg-gradient-to-tr from-violet-400/30 via-fuchsia-300/20 to-transparent blur-3xl animate-float-b"
          style={{ animationDelay: '-5s' }}
        />

        {/* Crisp colorful moving geometric objects */}
        <div className="absolute top-[10%] left-[8%] w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-400/60 to-indigo-500/50 shadow-sm animate-float-a" />
        <div
          className="absolute top-[18%] right-[10%] w-20 h-20 rounded-full bg-gradient-to-tr from-rose-400/55 to-amber-400/55 shadow-sm animate-float-b"
          style={{ animationDelay: '-2s' }}
        />
        <div
          className="absolute bottom-[14%] left-[12%] w-24 h-10 rounded-full bg-gradient-to-r from-emerald-400/60 to-cyan-400/55 shadow-sm animate-float-c"
          style={{ animationDelay: '-4s' }}
        />
        <div
          className="absolute bottom-[12%] right-[14%] w-14 h-14 rounded-2xl border-4 border-violet-400/65 bg-violet-300/20 animate-float-a"
          style={{ animationDelay: '-7s' }}
        />
        <div
          className="hidden sm:block absolute top-[52%] left-[4%] w-10 h-10 rounded-full border-4 border-amber-400/70 bg-amber-300/25 animate-float-b"
          style={{ animationDelay: '-9s' }}
        />
        <div
          className="hidden sm:block absolute top-[48%] right-[5%] w-12 h-24 rounded-full bg-gradient-to-b from-fuchsia-400/50 to-purple-500/45 animate-float-c"
          style={{ animationDelay: '-6s' }}
        />
      </div>

      {/* Two-part Split Rectangle on Desktop, Clean Focused Card on Mobile */}
      <section
        aria-label="Nova authentication"
        className="relative z-10 animate-fade-up w-full max-w-[440px] md:max-w-[880px] rounded-2xl bg-light-bg/95 backdrop-blur-md border border-light-border shadow-md overflow-hidden grid grid-cols-1 md:grid-cols-2"
      >
        {/* Left Part (Desktop only): Concise Chatbot Info + 2 Small Info Boxes */}
        <div className="hidden md:flex bg-light-surface/90 border-r border-light-border p-xl flex-col justify-between gap-xl">
          <div className="flex items-center gap-sm">
            <NovaLogo size="md" />
            <span className="font-headline text-headline-md text-light-text">Nova</span>
          </div>

          <div className="flex flex-col gap-md sm:gap-lg">
            <div>
              <h1 className="font-display text-[1.5rem] sm:text-display-lg-mobile text-light-text text-balance">
                Think clearly, chat faster.
              </h1>
              <p className="font-reply text-reply-lg text-light-muted mt-xs">
                Your focused AI workspace for answers, code, and voice.
              </p>
            </div>

            {/* Two Small Info Boxes */}
            <div className="grid grid-cols-2 gap-sm">
              <div className="p-sm sm:p-md rounded-lg bg-light-bg border border-light-border flex flex-col gap-xs">
                <IconMessageCircle
                  size={18}
                  stroke={1.75}
                  className="text-light-text"
                  aria-hidden="true"
                />
                <p className="font-title text-title-md text-light-text">Smart chats</p>
                <p className="font-label text-label-sm text-light-muted">
                  Formatted replies and code blocks.
                </p>
              </div>

              <div className="p-sm sm:p-md rounded-lg bg-light-bg border border-light-border flex flex-col gap-xs">
                <IconWaveform
                  size={18}
                  stroke={1.75}
                  className="text-light-text"
                  aria-hidden="true"
                />
                <p className="font-title text-title-md text-light-text">Voice mode</p>
                <p className="font-label text-label-sm text-light-muted">
                  Dictate prompts or talk anytime.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-sm pt-xs">
            <p className="font-label text-label-sm text-light-muted">Nova AI Assistant</p>
          </div>
        </div>

        {/* Right Part: Login & Sign Up */}
        <div className="p-lg sm:p-xl bg-light-bg flex flex-col justify-center gap-md">
          <div className="flex md:hidden items-center gap-sm mb-xs">
            <NovaLogo size="md" />
            <span className="font-headline text-headline-md text-light-text">Nova</span>
          </div>

          <div className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-lg text-light-text">
              {isSignUp ? 'Create account' : 'Welcome back'}
            </h2>
            <p className="font-body text-body-md text-light-muted">
              {isSignUp
                ? 'Sign up to start chatting with Nova.'
                : 'Sign in to continue to your workspace.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-sm px-md rounded-md border border-light-red bg-light-bg flex items-center gap-sm"
            >
              <IconAlertCircle
                size={16}
                stroke={1.75}
                className="text-light-red shrink-0"
                aria-hidden="true"
              />
              <span className="font-body text-body-md text-light-red">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-sm">
            {isSignUp && (
              <div className="flex flex-col gap-xs">
                <label htmlFor="auth-name" className="font-label text-label-sm text-light-text">
                  Full name
                </label>
                <div className="relative flex items-center">
                  <IconUser
                    size={16}
                    stroke={1.75}
                    className="text-light-muted absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Your full name"
                    className="w-full pl-9 pr-md py-sm min-h-[40px] rounded-md bg-light-surface border border-light-border font-body text-body-md text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green focus:border-light-green transition-colors duration-state-change"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-col gap-xs">
              <label htmlFor="auth-email" className="font-label text-label-sm text-light-text">
                Email
              </label>
              <div className="relative flex items-center">
                <IconMail
                  size={16}
                  stroke={1.75}
                  className="text-light-muted absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-md py-sm min-h-[40px] rounded-md bg-light-surface border border-light-border font-body text-body-md text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green focus:border-light-green transition-colors duration-state-change"
                />
              </div>
            </div>

            <div className="flex flex-col gap-xs">
              <label htmlFor="auth-password" className="font-label text-label-sm text-light-text">
                Password
              </label>
              <div className="relative flex items-center">
                <IconLock
                  size={16}
                  stroke={1.75}
                  className="text-light-muted absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={isSignUp ? 'At least 8 characters' : 'Enter your password'}
                  className="w-full pl-9 pr-10 py-sm min-h-[40px] rounded-md bg-light-surface border border-light-border font-body text-body-md text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green focus:border-light-green transition-colors duration-state-change"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded-md text-light-muted hover:text-light-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
                >
                  {showPassword ? (
                    <IconEyeOff size={16} stroke={1.75} aria-hidden="true" />
                  ) : (
                    <IconEye size={16} stroke={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
              {isSignUp && (
                <div className="flex items-center gap-xs mt-0.5">
                  <IconCheck
                    size={14}
                    stroke={2}
                    className={hasMinLength ? 'text-light-green' : 'text-light-muted opacity-50'}
                    aria-hidden="true"
                  />
                  <span
                    className={`font-label text-label-sm ${
                      hasMinLength ? 'text-light-green' : 'text-light-muted'
                    }`}
                  >
                    At least 8 characters
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-xs w-full min-h-[40px] inline-flex items-center justify-center gap-sm px-md py-sm rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-transform duration-state-change active:scale-[0.98] hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
            >
              {isSubmitting ? (
                <span className="inline-flex items-center gap-1.5" aria-label="Submitting">
                  <span className="w-1.5 h-1.5 rounded-full bg-light-on-primary dot-bounce-1" />
                  <span className="w-1.5 h-1.5 rounded-full bg-light-on-primary dot-bounce-2" />
                  <span className="w-1.5 h-1.5 rounded-full bg-light-on-primary dot-bounce-3" />
                </span>
              ) : (
                <>
                  <span>{isSignUp ? 'Create account' : 'Sign in'}</span>
                  <IconArrowRight size={16} stroke={1.75} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <p className="text-center font-body text-body-md text-light-muted">
            {isSignUp ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-label text-light-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green rounded-xs"
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-label text-light-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green rounded-xs"
                >
                  Sign up
                </button>
              </>
            )}
          </p>
        </div>
      </section>
    </main>
  );
}

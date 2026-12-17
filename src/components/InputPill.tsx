import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  IconArrowUp,
  IconCheck,
  IconChevronDown,
  IconMicrophone,
  IconMicrophoneOff,
  IconPaperclip,
  IconPlayerStopFilled,
  IconPlus,
  IconWaveform,
  IconX,
} from '@tabler/icons-react';
import { useDismissable } from '../hooks/useDismissable';
import type { AttachmentType } from '../types/chat';
import { AttachMenu } from './AttachMenu';

interface InputPillProps {
  value: string;
  onChange: (value: string) => void;
  onSend: (attachmentLabel?: string) => void;
  onStop: () => void;
  onOpenVoiceMode: () => void;
  dictationLanguage: 'en-US' | 'hi-IN';
  onChangeDictationLanguage: (lang: 'en-US' | 'hi-IN') => void;
  enterToSend: boolean;
  enableVoiceMode: boolean;
  isGenerating: boolean;
  isOffline: boolean;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const ATTACHMENT_LABELS: Record<AttachmentType, string> = {
  image: 'Image attached',
  file: 'Document attached',
  camera: 'Camera capture',
};

const DICTATION_LANGUAGES: { value: 'en-US' | 'hi-IN'; label: string }[] = [
  { value: 'en-US', label: 'English' },
  { value: 'hi-IN', label: 'Hindi / Hinglish' },
];

export function InputPill({
  value,
  onChange,
  onSend,
  onStop,
  onOpenVoiceMode,
  dictationLanguage,
  onChangeDictationLanguage,
  enterToSend,
  enableVoiceMode,
  isGenerating,
  isOffline,
}: InputPillProps) {
  const [isAttachOpen, setIsAttachOpen] = useState(false);
  const [isMicMenuOpen, setIsMicMenuOpen] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [stagedAttachment, setStagedAttachment] = useState<string | null>(null);

  const attachContainerRef = useRef<HTMLDivElement>(null);
  const attachBtnRef = useRef<HTMLButtonElement>(null);
  const micMenuContainerRef = useRef<HTMLDivElement>(null);
  const micMenuBtnRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const attachMenuId = useId();
  const micMenuId = useId();

  const closeAttachMenu = useCallback(() => setIsAttachOpen(false), []);
  const closeMicMenu = useCallback(() => setIsMicMenuOpen(false), []);

  useDismissable({
    isOpen: isAttachOpen,
    onClose: closeAttachMenu,
    containerRef: attachContainerRef,
    returnFocusRef: attachBtnRef,
  });

  useDismissable({
    isOpen: isMicMenuOpen,
    onClose: closeMicMenu,
    containerRef: micMenuContainerRef,
    returnFocusRef: micMenuBtnRef,
  });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [value]);

  const stopDictation = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;
    setIsDictating(false);
  }, []);

  useEffect(() => {
    return () => {
      stopDictation();
    };
  }, [stopDictation]);

  const handleToggleDictation = () => {
    if (isOffline) return;

    if (isDictating) {
      stopDictation();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      // Graceful fallback when browser SpeechRecognition API is unavailable
      const prefix = value.trim() ? `${value.trim()} ` : '';
      onChange(`${prefix}Help me draft a clean architecture summary.`);
      textareaRef.current?.focus();
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = dictationLanguage;
      recognition.interimResults = true;
      recognition.continuous = false;

      const baseValue = value.trim() ? `${value.trim()} ` : '';

      recognition.onresult = (event) => {
        const spoken: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i]?.[0]?.transcript;
          if (item) spoken.push(item);
        }
        onChange(`${baseValue}${spoken.join(' ').trim()}`);
      };

      recognition.onerror = () => {
        setIsDictating(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsDictating(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      setIsDictating(true);
      recognition.start();
    } catch {
      setIsDictating(false);
    }
  };

  const handleSelectAttachment = (type: AttachmentType) => {
    setStagedAttachment(ATTACHMENT_LABELS[type]);
    setIsAttachOpen(false);
    textareaRef.current?.focus();
  };

  const canSubmit = !isOffline && (value.trim().length > 0 || stagedAttachment !== null);
  const showActionButton = isGenerating || canSubmit;

  const handleSubmit = () => {
    if (isDictating) {
      stopDictation();
    }
    if (isGenerating) {
      onStop();
      return;
    }
    if (!canSubmit) return;
    onSend(stagedAttachment ?? undefined);
    setStagedAttachment(null);
  };

  return (
    <div ref={attachContainerRef} className="relative w-full">
      {isAttachOpen && <AttachMenu id={attachMenuId} onSelect={handleSelectAttachment} />}

      {stagedAttachment && (
        <div className="mb-xs flex items-center min-w-0">
          <span className="inline-flex max-w-full min-w-0 items-center gap-xs px-sm py-xs rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-label text-label-sm text-light-text dark:text-dark-text">
            <IconPaperclip
              size={14}
              stroke={1.75}
              className="text-light-muted dark:text-dark-muted shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{stagedAttachment}</span>
            <button
              type="button"
              onClick={() => setStagedAttachment(null)}
              aria-label="Remove attachment"
              className="text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text shrink-0"
            >
              <IconX size={13} stroke={1.75} aria-hidden="true" />
            </button>
          </span>
        </div>
      )}

      {/* Two-row Composer Card */}
      <div className="rounded-2xl bg-light-bg/85 dark:bg-dark-surface/85 backdrop-blur-md border border-light-border dark:border-dark-border shadow-xs focus-within:ring-1 focus-within:ring-light-green dark:focus-within:ring-dark-green focus-within:border-light-green dark:focus-within:border-dark-green transition-shadow duration-state-change">
        <div className="px-md pt-md pb-xs">
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            disabled={isOffline}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              const shouldSend = enterToSend
                ? event.key === 'Enter' && !event.shiftKey
                : event.key === 'Enter' && (event.metaKey || event.ctrlKey);
              if (shouldSend) {
                event.preventDefault();
                if (!isGenerating && canSubmit) {
                  handleSubmit();
                }
              }
            }}
            aria-label="Message Nova"
            placeholder={
              isOffline
                ? 'Reconnect to message Nova'
                : isDictating
                  ? 'Listening...'
                  : 'How can I help you today?'
            }
            className="w-full bg-transparent border-0 resize-none py-0.5 text-body-md text-light-text dark:text-dark-text placeholder:text-light-muted dark:placeholder:text-dark-muted focus:ring-0 focus:outline-none max-h-36 disabled:opacity-60"
          />
        </div>

        <div className="px-sm pb-sm pt-xs flex items-center justify-between gap-sm">
          {/* Left: Attach (+) */}
          <button
            ref={attachBtnRef}
            type="button"
            onClick={() => setIsAttachOpen((prev) => !prev)}
            aria-label="Add attachment"
            aria-haspopup="menu"
            aria-expanded={isAttachOpen}
            aria-controls={attachMenuId}
            disabled={isOffline}
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-full text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg shrink-0 transition-colors duration-state-change disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconPlus size={18} stroke={1.75} aria-hidden="true" />
          </button>

          {/* Right: Dictation Mic + Language Chevron + Voice Mode Waveform + Send/Stop */}
          <div className="flex items-center gap-xs shrink-0">
            {enableVoiceMode && (
              <>
                <div ref={micMenuContainerRef} className="relative flex items-center">
                  <button
                    type="button"
                    onClick={handleToggleDictation}
                    disabled={isOffline}
                    aria-label={isDictating ? 'Stop voice dictation' : 'Voice dictation'}
                    aria-pressed={isDictating}
                    title={isDictating ? 'Stop dictation' : 'Dictate message'}
                    className={`relative inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-full transition-colors duration-state-change disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
                      isDictating
                        ? 'bg-light-surface dark:bg-dark-bg text-light-green dark:text-dark-green'
                        : 'text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg'
                    }`}
                  >
                    {isDictating ? (
                      <>
                        <IconMicrophoneOff size={18} stroke={1.75} aria-hidden="true" />
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-light-green dark:bg-dark-green absolute top-1 right-1"
                          aria-hidden="true"
                        />
                      </>
                    ) : (
                      <IconMicrophone size={18} stroke={1.75} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    ref={micMenuBtnRef}
                    type="button"
                    onClick={() => setIsMicMenuOpen((prev) => !prev)}
                    disabled={isOffline}
                    aria-label="Dictation language options"
                    aria-haspopup="menu"
                    aria-expanded={isMicMenuOpen}
                    aria-controls={micMenuId}
                    className="inline-flex items-center justify-center w-6 h-9 sm:w-5 sm:h-8 rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg transition-colors duration-state-change disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
                  >
                    <IconChevronDown size={13} stroke={1.75} aria-hidden="true" />
                  </button>

                  {isMicMenuOpen && (
                    <div
                      id={micMenuId}
                      role="menu"
                      aria-label="Dictation language"
                      className="absolute bottom-11 right-0 w-40 max-w-[calc(100vw-2rem)] p-xs rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm z-30"
                    >
                      {DICTATION_LANGUAGES.map((lang) => {
                        const isSelected = dictationLanguage === lang.value;
                        return (
                          <button
                            key={lang.value}
                            type="button"
                            role="menuitemradio"
                            aria-checked={isSelected}
                            onClick={() => {
                              onChangeDictationLanguage(lang.value);
                              setIsMicMenuOpen(false);
                              micMenuBtnRef.current?.focus();
                            }}
                            className="w-full flex items-center justify-between px-sm py-xs rounded-md text-left hover:bg-light-surface dark:hover:bg-dark-bg text-light-text dark:text-dark-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
                          >
                            <span className="font-body text-body-md">{lang.label}</span>
                            {isSelected && (
                              <IconCheck
                                size={14}
                                stroke={2}
                                className="text-light-green dark:text-dark-green shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onOpenVoiceMode}
                  disabled={isOffline}
                  aria-label="Use voice mode"
                  title="Use voice mode"
                  className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-full text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg transition-colors duration-state-change disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
                >
                  <IconWaveform size={18} stroke={1.75} aria-hidden="true" />
                </button>
              </>
            )}

            {showActionButton && (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!isGenerating && !canSubmit}
                aria-label={isGenerating ? 'Stop generating' : 'Send message'}
                className={`ml-xs inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-full shrink-0 transition-transform duration-state-change active:scale-[0.94] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
                  isGenerating
                    ? 'bg-light-red dark:bg-dark-red text-light-on-primary dark:text-dark-on-primary'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary disabled:opacity-40'
                }`}
              >
                {isGenerating ? (
                  <IconPlayerStopFilled size={15} aria-hidden="true" />
                ) : (
                  <IconArrowUp size={17} stroke={1.75} aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

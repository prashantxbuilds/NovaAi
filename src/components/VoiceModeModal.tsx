import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IconMicrophone,
  IconMicrophoneOff,
  IconPlayerStopFilled,
  IconVolume,
  IconWaveform,
  IconX,
} from '@tabler/icons-react';
import { generateVoiceReplyApi } from '../lib/api';

type VoicePhase = 'listening' | 'thinking' | 'speaking' | 'muted' | 'error';

interface VoiceModeModalProps {
  isOpen: boolean;
  language: 'en-US' | 'hi-IN';
  onClose: () => void;
  onVoiceTurnComplete: (userTranscript: string, assistantReply: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
}

const SAMPLE_VOICE_PROMPTS = [
  'Summarize the key risks in our Q4 architecture RFC.',
  'How do I avoid flickering in a streaming markdown parser?',
  'Give me three clean onboarding ideas for a notes app.',
];

export function VoiceModeModal({
  isOpen,
  language,
  onClose,
  onVoiceTurnComplete,
}: VoiceModeModalProps) {
  const [phase, setPhase] = useState<VoicePhase>('listening');
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [replyPreview, setReplyPreview] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const sampleIndexRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const stopAudioAndTimers = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis errors
      }
    }
  }, []);

  const triggerAssistantReply = useCallback(
    async (spokenText: string) => {
      const cleanPrompt = spokenText.trim();
      if (!cleanPrompt) return;

      setVoiceError(null);
      setTranscript(cleanPrompt);
      setPhase('thinking');

      try {
        const reply = await generateVoiceReplyApi(cleanPrompt);
        if (!mountedRef.current) return;

        const plainReply = reply.replace(/```[\s\S]*?```/g, '[code snippet added to chat]').trim();
        setReplyPreview(plainReply);
        setPhase('speaking');
        onVoiceTurnComplete(cleanPrompt, reply);

        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(plainReply.slice(0, 260));
            utterance.lang = language;
            utterance.onend = () => {
              if (mountedRef.current) {
                setPhase((current) => (current === 'speaking' ? 'listening' : current));
              }
            };
            utterance.onerror = () => {
              if (mountedRef.current) {
                setPhase('listening');
              }
            };
            window.speechSynthesis.speak(utterance);
            return;
          } catch {
            // Fall through to timer fallback
          }
        }

        timerRef.current = window.setTimeout(() => {
          if (mountedRef.current) {
            setPhase('listening');
          }
        }, 2800);
      } catch (err) {
        if (!mountedRef.current) return;
        setVoiceError(err instanceof Error ? err.message : 'Unable to generate voice response.');
        setPhase('error');
      }
    },
    [language, onVoiceTurnComplete],
  );

  const startListening = useCallback(() => {
    stopAudioAndTimers();
    setPhase('listening');

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.lang = language;
      rec.interimResults = true;
      rec.continuous = false;

      let latestText = '';
      rec.onresult = (event) => {
        const parts: string[] = [];
        let isFinal = false;
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          if (item?.[0]?.transcript) {
            parts.push(item[0].transcript);
          }
          if (item?.isFinal) {
            isFinal = true;
          }
        }
        latestText = parts.join(' ').trim();
        setTranscript(latestText);
        if (isFinal && latestText) {
          rec.stop();
          triggerAssistantReply(latestText);
        }
      };

      rec.onerror = () => {
        // Keep manual speak button ready without throwing errors
      };

      rec.onend = () => {
        recognitionRef.current = null;
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      // Gracefully degrade if mic permission is blocked
    }
  }, [language, stopAudioAndTimers, triggerAssistantReply]);

  useEffect(() => {
    if (!isOpen) {
      stopAudioAndTimers();
      setTranscript('');
      setReplyPreview('');
      setVoiceError(null);
      setIsMuted(false);
      return;
    }

    startListening();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      stopAudioAndTimers();
    };
  }, [isOpen, onClose, startListening, stopAudioAndTimers]);

  if (!isOpen) return null;

  const handleToggleMute = () => {
    if (isMuted) {
      setIsMuted(false);
      startListening();
    } else {
      setIsMuted(true);
      stopAudioAndTimers();
      setPhase('muted');
    }
  };

  const handleQuickSpeak = () => {
    if (phase === 'speaking') {
      stopAudioAndTimers();
      setPhase(isMuted ? 'muted' : 'listening');
      return;
    }
    const prompt = SAMPLE_VOICE_PROMPTS[sampleIndexRef.current % SAMPLE_VOICE_PROMPTS.length];
    sampleIndexRef.current += 1;
    void triggerAssistantReply(prompt);
  };

  const statusLabel =
    phase === 'error'
      ? 'Voice unavailable'
      : phase === 'muted'
        ? 'Microphone muted'
        : phase === 'thinking'
          ? 'Thinking...'
          : phase === 'speaking'
            ? 'Speaking...'
            : 'Listening...';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nova Voice Mode"
      className="fixed inset-0 z-50 flex items-center justify-center bg-light-bg/95 dark:bg-dark-bg/95 backdrop-blur-xs px-sm sm:px-md pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="animate-fade-up w-full max-w-[440px] max-h-[92dvh] overflow-y-auto p-lg sm:p-xl rounded-2xl bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border flex flex-col items-center gap-md sm:gap-lg text-center shadow-lg">
        <div className="w-full flex items-center justify-between">
          <span className="inline-flex items-center gap-xs font-label text-label-sm text-light-muted dark:text-dark-muted">
            <span
              className={`w-2 h-2 rounded-full ${
                phase === 'muted' || phase === 'error'
                  ? 'bg-light-red dark:bg-dark-red'
                  : 'bg-light-green dark:bg-dark-green'
              }`}
              aria-hidden="true"
            />
            <span>Voice mode · Nova</span>
          </span>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice mode"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconX size={18} stroke={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Waveform Circle */}
        <div className="relative flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-full bg-light-surface dark:bg-dark-bg border border-light-border dark:border-dark-border">
          {phase === 'thinking' ? (
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-light-green dark:bg-dark-green dot-bounce-1" />
              <span className="w-2.5 h-2.5 rounded-full bg-light-green dark:bg-dark-green dot-bounce-2" />
              <span className="w-2.5 h-2.5 rounded-full bg-light-green dark:bg-dark-green dot-bounce-3" />
            </div>
          ) : phase === 'speaking' ? (
            <IconVolume
              size={36}
              stroke={1.6}
              className="text-light-green dark:text-dark-green animate-pulse"
              aria-hidden="true"
            />
          ) : phase === 'muted' || phase === 'error' ? (
            <IconMicrophoneOff
              size={34}
              stroke={1.6}
              className="text-light-red dark:text-dark-red"
              aria-hidden="true"
            />
          ) : (
            <IconWaveform
              size={36}
              stroke={1.6}
              className="text-light-text dark:text-dark-text animate-pulse"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex flex-col gap-xs w-full">
          <p className="font-headline text-headline-md text-light-text dark:text-dark-text">
            {statusLabel}
          </p>
          <p className="font-body text-body-md text-light-muted dark:text-dark-muted min-h-[22px] line-clamp-2">
            {phase === 'error' && voiceError
              ? voiceError
              : phase === 'speaking' && replyPreview
                ? replyPreview
                : transcript || 'Speak naturally, or tap Speak below to test a voice turn.'}
          </p>
        </div>

        <div className="flex items-center justify-center gap-md pt-xs">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            aria-pressed={isMuted}
            className={`inline-flex items-center justify-center w-12 h-12 rounded-full border transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
              isMuted
                ? 'border-light-red dark:border-dark-red text-light-red dark:text-dark-red bg-light-surface dark:bg-dark-bg'
                : 'border-light-border dark:border-dark-border text-light-text dark:text-dark-text bg-light-surface dark:bg-dark-bg hover:border-light-muted dark:hover:border-dark-muted'
            }`}
          >
            {isMuted ? (
              <IconMicrophoneOff size={20} stroke={1.75} aria-hidden="true" />
            ) : (
              <IconMicrophone size={20} stroke={1.75} aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleQuickSpeak}
            className="inline-flex items-center gap-xs px-md h-12 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-transform duration-state-change active:scale-[0.97] hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            {phase === 'speaking' ? (
              <>
                <IconPlayerStopFilled size={16} aria-hidden="true" />
                <span>Stop speaking</span>
              </>
            ) : (
              <>
                <IconWaveform size={18} stroke={1.75} aria-hidden="true" />
                <span>Speak</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="End voice mode"
            className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-light-red dark:bg-dark-red text-light-on-primary dark:text-dark-on-primary transition-transform duration-state-change active:scale-[0.97] hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconX size={20} stroke={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

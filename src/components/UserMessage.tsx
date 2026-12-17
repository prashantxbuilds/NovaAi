import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  IconCheck,
  IconCopy,
  IconCursorText,
  IconPaperclip,
  IconPencil,
  IconX,
} from '@tabler/icons-react';
import { useDismissable } from '../hooks/useDismissable';
import type { ChatMessage } from '../types/chat';

interface UserMessageProps {
  message: ChatMessage;
  onEditMessage?: (messageId: string, nextContent: string) => void;
  disabled?: boolean;
}

const LONG_PRESS_MS = 450;
const MOVE_THRESHOLD_PX = 10;

export function UserMessage({ message, onEditMessage, disabled = false }: UserMessageProps) {
  const [showActions, setShowActions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [copied, setCopied] = useState(false);
  const [isSelectMode, setIsSelectMode] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const holdTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);

  const closeActions = useCallback(() => {
    setShowActions(false);
  }, []);

  useDismissable({
    isOpen: showActions,
    onClose: closeActions,
    containerRef,
  });

  useEffect(() => {
    setDraft(message.content);
  }, [message.content]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
    }
  }, [isEditing]);

  const cancelHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isEditing) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    setIsSelectMode(false);
    cancelHoldTimer();
    pressOriginRef.current = { x: event.clientX, y: event.clientY };

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      pressOriginRef.current = null;
      setShowActions(true);
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pressOriginRef.current) return;
    const dx = Math.abs(event.clientX - pressOriginRef.current.x);
    const dy = Math.abs(event.clientY - pressOriginRef.current.y);
    if (dx > MOVE_THRESHOLD_PX || dy > MOVE_THRESHOLD_PX) {
      cancelHoldTimer();
    }
  };

  const handleContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (isEditing || isSelectMode) return;
    event.preventDefault();
    cancelHoldTimer();
    setShowActions(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
    } catch {
      const el = textRef.current;
      if (el) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        document.execCommand('copy');
        sel?.removeAllRanges();
      }
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      setShowActions(false);
    }, 800);
  };

  const handleSelectText = () => {
    setIsSelectMode(true);
    setShowActions(false);
    window.requestAnimationFrame(() => {
      const el = textRef.current;
      if (!el) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  };

  const handleStartEdit = () => {
    if (disabled) return;
    setShowActions(false);
    setIsSelectMode(false);
    setDraft(message.content);
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setDraft(message.content);
    setIsEditing(false);
  };

  const handleSaveEdit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    setIsEditing(false);
    if (onEditMessage) {
      onEditMessage(message.id, trimmed);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      handleCancelEdit();
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSaveEdit();
    }
  };

  return (
    <div ref={containerRef} className="relative flex flex-col items-end gap-1.5 min-w-0">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={cancelHoldTimer}
        onPointerCancel={cancelHoldTimer}
        onPointerLeave={cancelHoldTimer}
        onContextMenu={handleContextMenu}
        style={!isSelectMode && !isEditing ? { WebkitTouchCallout: 'none' } : undefined}
        className={`min-w-0 rounded-2xl bg-light-surface dark:bg-dark-surface border transition-colors duration-state-change ${
          showActions
            ? 'border-light-muted dark:border-dark-muted'
            : 'border-light-border dark:border-dark-border'
        } ${
          isEditing
            ? 'w-full max-w-[95%] sm:max-w-[82%] p-sm sm:p-md'
            : 'max-w-[90%] sm:max-w-[78%] px-md py-sm'
        }`}
      >
        {message.attachmentLabel && (
          <div className="inline-flex max-w-full items-center gap-xs mb-xs px-sm py-0.5 rounded-md bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border font-label text-label-sm text-light-muted dark:text-dark-muted">
            <IconPaperclip size={13} stroke={1.75} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{message.attachmentLabel}</span>
          </div>
        )}

        {isEditing ? (
          <div className="flex flex-col gap-sm">
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 240)}px`;
              }}
              onKeyDown={handleKeyDown}
              aria-label="Edit your message"
              rows={2}
              className="w-full resize-none rounded-lg bg-light-bg dark:bg-dark-bg border border-light-border dark:border-dark-border px-sm py-xs font-body text-body-md text-light-text dark:text-dark-text focus:outline-none focus:ring-1 focus:ring-light-green dark:focus:ring-dark-green"
            />
            <div className="flex items-center justify-end gap-xs">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex items-center gap-1 px-sm py-1.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-[12px] font-medium text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
              >
                <IconX size={14} stroke={1.75} aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={!draft.trim()}
                className="inline-flex items-center gap-1 px-sm py-1.5 rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[12px] font-medium hover:opacity-90 disabled:opacity-50 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
              >
                <IconCheck size={14} stroke={1.75} aria-hidden="true" />
                <span>Save &amp; Send</span>
              </button>
            </div>
          </div>
        ) : (
          <p
            ref={textRef}
            className={`font-body text-body-md text-light-text dark:text-dark-text text-pretty whitespace-pre-wrap break-words min-w-0 ${
              isSelectMode ? 'select-text' : 'select-none sm:select-text'
            }`}
          >
            {message.content}
          </p>
        )}
      </div>

      {!isEditing && showActions && (
        <div
          role="menu"
          aria-label="Message actions"
          className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-md animate-fade-up z-20"
        >
          {onEditMessage && (
            <button
              type="button"
              role="menuitem"
              onClick={handleStartEdit}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-[12px] font-medium text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg disabled:opacity-40 disabled:pointer-events-none transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
            >
              <IconPencil size={14} stroke={1.75} aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-[12px] font-medium text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            {copied ? (
              <>
                <IconCheck
                  size={14}
                  stroke={1.75}
                  className="text-light-green dark:text-dark-green"
                  aria-hidden="true"
                />
                <span className="text-light-green dark:text-dark-green">Copied</span>
              </>
            ) : (
              <>
                <IconCopy size={14} stroke={1.75} aria-hidden="true" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleSelectText}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-[12px] font-medium text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-bg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconCursorText size={14} stroke={1.75} aria-hidden="true" />
            <span>Select text</span>
          </button>
        </div>
      )}
    </div>
  );
}

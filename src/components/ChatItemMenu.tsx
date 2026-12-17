import { useCallback, useId, useRef, useState } from 'react';
import { IconDots, IconPencil, IconPin, IconPinnedOff, IconTrash } from '@tabler/icons-react';
import { useDismissable } from '../hooks/useDismissable';

interface ChatItemMenuProps {
  chatTitle: string;
  isActive: boolean;
  isPinned?: boolean;
  alwaysVisible?: boolean;
  menuAlign?: 'left' | 'right';
  onTogglePin: () => void;
  onStartRename: () => void;
  onDelete?: () => void;
}

export function ChatItemMenu({
  chatTitle,
  isActive,
  isPinned = false,
  alwaysVisible = false,
  menuAlign = 'right',
  onTogglePin,
  onStartRename,
  onDelete,
}: ChatItemMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const closeMenu = useCallback(() => setIsOpen(false), []);

  useDismissable({
    isOpen,
    onClose: closeMenu,
    containerRef,
    returnFocusRef: buttonRef,
  });

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        aria-label={`Chat actions for ${chatTitle}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        className={`inline-flex items-center justify-center rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
          alwaysVisible
            ? 'w-8 h-8 md:w-7 md:h-7 hover:bg-light-surface dark:hover:bg-dark-surface opacity-100'
            : isActive || isOpen
              ? 'w-7 h-7 md:w-6 md:h-6 opacity-100'
              : 'w-7 h-7 md:w-6 md:h-6 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100'
        }`}
      >
        <IconDots size={16} stroke={1.75} aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={menuId}
          role="menu"
          aria-label={`Actions for ${chatTitle}`}
          className={`absolute top-8 w-36 p-xs rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm z-30 ${
            menuAlign === 'left' ? 'left-0' : 'right-0'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              setIsOpen(false);
              onTogglePin();
            }}
            className="w-full flex items-center gap-sm px-sm py-xs rounded-md hover:bg-light-surface dark:hover:bg-dark-bg text-light-text dark:text-dark-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            {isPinned ? (
              <IconPinnedOff
                size={15}
                stroke={1.75}
                className="text-light-muted dark:text-dark-muted shrink-0"
                aria-hidden="true"
              />
            ) : (
              <IconPin
                size={15}
                stroke={1.75}
                className="text-light-muted dark:text-dark-muted shrink-0"
                aria-hidden="true"
              />
            )}
            <span className="font-label text-label-sm">{isPinned ? 'Unpin' : 'Pin'}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              setIsOpen(false);
              onStartRename();
            }}
            className="w-full flex items-center gap-sm px-sm py-xs rounded-md hover:bg-light-surface dark:hover:bg-dark-bg text-light-text dark:text-dark-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconPencil
              size={15}
              stroke={1.75}
              className="text-light-muted dark:text-dark-muted shrink-0"
              aria-hidden="true"
            />
            <span className="font-label text-label-sm">Rename</span>
          </button>

          {onDelete && (
            <button
              type="button"
              role="menuitem"
              onClick={(event) => {
                event.stopPropagation();
                setIsOpen(false);
                onDelete();
              }}
              className="w-full flex items-center gap-sm px-sm py-xs rounded-md hover:bg-light-surface dark:hover:bg-dark-bg text-light-red dark:text-dark-red transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
            >
              <IconTrash size={15} stroke={1.75} className="shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">Delete</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

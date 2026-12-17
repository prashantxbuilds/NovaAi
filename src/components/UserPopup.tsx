import { useCallback, useId, useRef, useState } from 'react';
import { IconChevronDown, IconLogout, IconSettings } from '@tabler/icons-react';
import { useDismissable } from '../hooks/useDismissable';
import type { UserProfile } from '../types/chat';

interface UserPopupProps {
  user: UserProfile;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export function UserPopup({ user, onOpenSettings, onSignOut }: UserPopupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupId = useId();

  const closePopup = useCallback(() => setIsOpen(false), []);

  useDismissable({
    isOpen,
    onClose: closePopup,
    containerRef,
    returnFocusRef: triggerRef,
  });

  const displayName = user.name.trim().split(/\s+/)[0] || user.name;

  return (
    <div
      ref={containerRef}
      className="relative px-sm py-sm border-t border-light-border dark:border-dark-border shrink-0 flex items-center"
    >
      {isOpen && (
        <div
          id={popupId}
          role="menu"
          aria-label="Account menu"
          className="absolute bottom-14 left-sm right-sm p-xs rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-sm z-40 flex flex-col gap-0.5"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onOpenSettings();
            }}
            className="w-full flex items-center gap-sm px-sm py-sm rounded-md hover:bg-light-surface dark:hover:bg-dark-bg text-light-text dark:text-dark-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconSettings
              size={16}
              stroke={1.75}
              className="text-light-muted dark:text-dark-muted shrink-0"
              aria-hidden="true"
            />
            <span className="font-body text-body-md">Settings</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onSignOut();
            }}
            className="w-full flex items-center gap-sm px-sm py-sm rounded-md hover:bg-light-surface dark:hover:bg-dark-bg text-light-red dark:text-dark-red transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconLogout size={16} stroke={1.75} className="shrink-0" aria-hidden="true" />
            <span className="font-body text-body-md">Sign out</span>
          </button>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={popupId}
        aria-label={`Account menu for ${user.name}`}
        className="w-full min-w-0 flex items-center justify-between gap-sm p-xs rounded-md hover:bg-light-surface dark:hover:bg-dark-surface text-left transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
      >
        <div className="flex items-center gap-sm min-w-0">
          <div className="relative w-7 h-7 rounded-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-center shrink-0 overflow-hidden">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-label text-label-sm text-light-text dark:text-dark-text">
                {user.initials}
              </span>
            )}
          </div>
          <div className="min-w-0 flex items-center gap-1">
            <span className="font-label text-label-lg text-light-text dark:text-dark-text truncate">
              {displayName}
            </span>
            <span className="font-label text-label-sm text-light-muted dark:text-dark-muted shrink-0">
              · Free
            </span>
          </div>
        </div>

        <IconChevronDown
          size={14}
          stroke={1.75}
          className={`text-light-muted dark:text-dark-muted shrink-0 transition-transform duration-state-change ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

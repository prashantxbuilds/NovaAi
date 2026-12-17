import { useEffect, useRef, useState } from 'react';
import { IconLayoutSidebar, IconMenu2, IconPin, IconPlus } from '@tabler/icons-react';
import type { ChatThread } from '../types/chat';
import { ChatItemMenu } from './ChatItemMenu';

interface TopBarProps {
  activeChat: ChatThread | null;
  onTogglePinChat: (chatId: string) => void;
  onRenameChat: (chatId: string, nextTitle: string) => void;
  isMobileSidebarOpen: boolean;
  onOpenMobileSidebar: () => void;
  isDesktopSidebarCollapsed: boolean;
  onExpandDesktopSidebar: () => void;
  onNewChat: () => void;
}

export function TopBar({
  activeChat,
  onTogglePinChat,
  onRenameChat,
  isMobileSidebarOpen,
  onOpenMobileSidebar,
  isDesktopSidebarCollapsed,
  onExpandDesktopSidebar,
  onNewChat,
}: TopBarProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const renameInputRef = useRef<HTMLInputElement>(null);

  const hasStartedChat = Boolean(activeChat && activeChat.messages.length > 0);

  useEffect(() => {
    setIsRenaming(false);
  }, [activeChat?.id]);

  useEffect(() => {
    if (isRenaming && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [isRenaming]);

  const startRename = () => {
    if (!activeChat) return;
    setDraftTitle(activeChat.title);
    setIsRenaming(true);
  };

  const commitRename = () => {
    if (!activeChat) {
      setIsRenaming(false);
      return;
    }
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(activeChat.id, trimmed);
    }
    setIsRenaming(false);
  };

  return (
    <header className="sticky top-0 z-20 shrink-0 bg-light-bg/85 dark:bg-dark-bg/85 backdrop-blur-md border-b border-light-border dark:border-dark-border px-sm sm:px-md md:px-lg pt-[max(0.5rem,env(safe-area-inset-top))] pb-sm flex items-center justify-between gap-sm">
      <div className="flex items-center gap-xs min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open sidebar"
          aria-expanded={isMobileSidebarOpen}
          className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
        >
          <IconMenu2 size={19} stroke={1.75} aria-hidden="true" />
        </button>

        {isDesktopSidebarCollapsed && (
          <div className="hidden md:flex items-center gap-xs mr-xs shrink-0">
            <button
              type="button"
              onClick={onExpandDesktopSidebar}
              aria-label="Expand sidebar"
              aria-expanded={!isDesktopSidebarCollapsed}
              title="Expand sidebar (Ctrl+B)"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
            >
              <IconLayoutSidebar size={18} stroke={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onNewChat}
              aria-label="New chat"
              title="New chat"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
            >
              <IconPlus size={18} stroke={1.75} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Active Chat Title + Pin/Rename menu */}
        {hasStartedChat && activeChat && (
          <div className="flex items-center gap-xs min-w-0 flex-1 max-w-[540px]">
            {isRenaming ? (
              <input
                ref={renameInputRef}
                type="text"
                value={draftTitle}
                aria-label="Rename active conversation"
                onChange={(event) => setDraftTitle(event.target.value)}
                onBlur={commitRename}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    commitRename();
                  } else if (event.key === 'Escape') {
                    event.preventDefault();
                    setIsRenaming(false);
                  }
                }}
                className="w-full max-w-[320px] px-sm py-1 rounded-md bg-light-surface border border-light-green font-label text-label-lg text-light-text focus:outline-none"
              />
            ) : (
              <>
                <div className="flex items-center gap-xs min-w-0">
                  {activeChat.isPinned && (
                    <IconPin
                      size={14}
                      stroke={1.75}
                      className="text-light-green shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    title={activeChat.title}
                    className="font-label text-label-lg text-light-text truncate select-none"
                  >
                    {activeChat.title}
                  </span>
                </div>

                <ChatItemMenu
                  chatTitle={activeChat.title}
                  isActive
                  isPinned={activeChat.isPinned}
                  alwaysVisible
                  menuAlign="left"
                  onTogglePin={() => onTogglePinChat(activeChat.id)}
                  onStartRename={startRename}
                />
              </>
            )}
          </div>
        )}
      </div>

      {/* Right actions: Mobile New Chat */}
      <div className="flex items-center gap-xs shrink-0">
        {hasStartedChat && (
          <button
            type="button"
            onClick={onNewChat}
            aria-label="Start new chat"
            title="New chat"
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
          >
            <IconPlus size={18} stroke={1.75} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}

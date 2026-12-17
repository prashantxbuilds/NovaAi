import { useEffect, useRef, useState } from 'react';
import {
  IconBooks,
  IconBox,
  IconChevronLeft,
  IconChevronRight,
  IconLayoutSidebar,
  IconPlus,
  IconSearch,
  IconX,
} from '@tabler/icons-react';
import type { ChatThread, UserProfile } from '../types/chat';
import { ChatList } from './ChatList';
import { UserPopup } from './UserPopup';

export type SidebarNavSection = 'chats' | 'projects' | 'library';

interface SidebarProps {
  chats: ChatThread[];
  activeChatId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onSelectChat: (chatId: string) => void;
  onTogglePinChat: (chatId: string) => void;
  onRenameChat: (chatId: string, nextTitle: string) => void;
  onDeleteChat: (chatId: string) => void;
  user: UserProfile;
  onOpenSettings: () => void;
  onSignOut: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isDesktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
  onOpenProjects: () => void;
  onOpenLibrary: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
}

export function Sidebar({
  chats,
  activeChatId,
  searchQuery,
  onSearchChange,
  onNewChat,
  onSelectChat,
  onTogglePinChat,
  onRenameChat,
  onDeleteChat,
  user,
  onOpenSettings,
  onSignOut,
  isMobileOpen,
  onCloseMobile,
  isDesktopCollapsed,
  onToggleDesktopCollapse,
  onOpenProjects,
  onOpenLibrary,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
}: SidebarProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<SidebarNavSection>('chats');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus();
    }
  }, [isSearchOpen]);

  const handleSelectChat = (chatId: string) => {
    setActiveNav('chats');
    onSelectChat(chatId);
    onCloseMobile();
  };

  const handleNewChat = () => {
    setActiveNav('chats');
    onNewChat();
    onCloseMobile();
  };

  const handleSearchToggle = () => {
    setIsSearchOpen((prev) => {
      const next = !prev;
      if (!next) {
        onSearchChange('');
      }
      return next;
    });
  };

  const handleOpenProjects = () => {
    setActiveNav('projects');
    onOpenProjects();
    onCloseMobile();
  };

  const handleOpenLibrary = () => {
    setActiveNav('library');
    onOpenLibrary();
    onCloseMobile();
  };

  const sidebarContent = (
    <>
      <div className="flex flex-col flex-1 min-h-0">
        {/* Top Utility Row */}
        <div className="px-sm pt-sm pb-xs flex items-center justify-between gap-xs shrink-0">
          <div className="flex items-center gap-xs">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth < 768) {
                  onCloseMobile();
                } else {
                  onToggleDesktopCollapse();
                }
              }}
              aria-label="Minimize sidebar"
              title="Minimize sidebar (Ctrl+B)"
              className="inline-flex items-center justify-center w-9 h-9 md:w-8 md:h-8 rounded-md text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
            >
              <IconLayoutSidebar size={17} stroke={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onGoBack}
              disabled={!canGoBack}
              aria-label="Previous chat"
              className="inline-flex items-center justify-center w-8 h-9 md:w-7 md:h-8 rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface disabled:opacity-35 disabled:pointer-events-none transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
            >
              <IconChevronLeft size={16} stroke={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onGoForward}
              disabled={!canGoForward}
              aria-label="Next chat"
              className="inline-flex items-center justify-center w-8 h-9 md:w-7 md:h-8 rounded-md text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface disabled:opacity-35 disabled:pointer-events-none transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
            >
              <IconChevronRight size={16} stroke={1.75} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
          >
            <IconX size={17} stroke={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* + New Button & Primary Navigation */}
        <div className="px-sm py-xs flex flex-col gap-0.5 shrink-0">
          <button
            type="button"
            onClick={handleNewChat}
            className="w-full flex items-center gap-sm px-sm py-sm mb-xs rounded-md bg-light-surface dark:bg-dark-surface text-light-text dark:text-dark-text font-label text-label-lg hover:border-light-border dark:hover:border-dark-border border border-transparent transition-all duration-state-change active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green"
          >
            <IconPlus size={17} stroke={1.75} aria-hidden="true" />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={handleSearchToggle}
            aria-expanded={isSearchOpen}
            className={`w-full flex items-center gap-sm px-sm py-2 md:py-1.5 rounded-md font-body text-body-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
              isSearchOpen
                ? 'bg-light-surface dark:bg-dark-surface text-light-text dark:text-dark-text'
                : 'text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface'
            }`}
          >
            <IconSearch size={17} stroke={1.75} aria-hidden="true" />
            <span>Search</span>
          </button>

          {isSearchOpen && (
            <div className="px-xs py-xs">
              <div className="relative flex items-center">
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => onSearchChange(event.target.value)}
                  placeholder="Filter chats..."
                  aria-label="Search chats"
                  className="w-full pl-sm pr-7 py-1.5 min-h-[36px] md:min-h-[32px] rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-body-md text-light-text dark:text-dark-text placeholder:text-light-muted dark:placeholder:text-dark-muted focus:outline-none focus:ring-1 focus:ring-light-green dark:focus-visible:ring-dark-green"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-1.5 text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text"
                  >
                    <IconX size={14} stroke={1.75} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleOpenProjects}
            className={`w-full flex items-center gap-sm px-sm py-2 md:py-1.5 rounded-md font-body text-body-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
              activeNav === 'projects'
                ? 'bg-light-surface dark:bg-dark-surface text-light-text dark:text-dark-text'
                : 'text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface'
            }`}
          >
            <IconBox size={17} stroke={1.75} aria-hidden="true" />
            <span>Projects</span>
          </button>

          <button
            type="button"
            onClick={handleOpenLibrary}
            className={`w-full flex items-center gap-sm px-sm py-2 md:py-1.5 rounded-md font-body text-body-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
              activeNav === 'library'
                ? 'bg-light-surface dark:bg-dark-surface text-light-text dark:text-dark-text'
                : 'text-light-text dark:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface'
            }`}
          >
            <IconBooks size={17} stroke={1.75} aria-hidden="true" />
            <span>Your library</span>
          </button>
        </div>

        {/* Scrollable Chats List */}
        <div className="flex-1 overflow-y-auto min-h-0 mt-xs">
          <ChatList
            chats={chats}
            activeChatId={activeChatId}
            searchQuery={searchQuery}
            onSelectChat={handleSelectChat}
            onTogglePinChat={onTogglePinChat}
            onRenameChat={onRenameChat}
            onDeleteChat={onDeleteChat}
          />
        </div>
      </div>

      {/* Bottom-left User Row + Popup */}
      <UserPopup
        user={user}
        onOpenSettings={onOpenSettings}
        onSignOut={onSignOut}
      />
    </>
  );

  return (
    <>
      {/* Desktop Collapsible 260px Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        aria-hidden={isDesktopCollapsed}
        className={`hidden md:flex shrink-0 h-dvh bg-light-bg dark:bg-dark-bg flex-col justify-between sticky top-0 self-start overflow-hidden transition-[width,opacity] duration-drawer-slide ease-drawer-slide ${
          isDesktopCollapsed
            ? 'w-0 opacity-0 border-r-0 pointer-events-none'
            : 'w-[260px] opacity-100 border-r border-light-border dark:border-dark-border'
        }`}
      >
        <div className="w-[260px] h-full flex flex-col justify-between min-h-0">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Slide-in Drawer (< 768px) */}
      <div
        className={`md:hidden fixed inset-0 z-40 transition-opacity duration-drawer-slide ease-drawer-slide ${
          isMobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isMobileOpen}
      >
        <div
          onClick={onCloseMobile}
          className="absolute inset-0 bg-light-text/30 dark:bg-black/60"
        />
        <aside
          role="dialog"
          aria-modal={isMobileOpen}
          aria-label="Navigation sidebar"
          className={`relative z-50 w-[260px] max-w-[85vw] h-dvh bg-light-bg dark:bg-dark-bg border-r border-light-border dark:border-dark-border flex flex-col justify-between pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] transition-transform duration-drawer-slide ease-drawer-slide ${
            isMobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {sidebarContent}
        </aside>
      </div>
    </>
  );
}

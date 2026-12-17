import { useEffect, useRef, useState } from 'react';
import {
  IconChevronDown,
  IconFilter,
  IconMessageOff,
  IconPin,
} from '@tabler/icons-react';
import { CHAT_GROUP_LABELS, CHAT_GROUP_ORDER } from '../data/mockData';
import type { ChatThread } from '../types/chat';
import { ChatItemMenu } from './ChatItemMenu';

interface ChatListProps {
  chats: ChatThread[];
  activeChatId: string | null;
  searchQuery: string;
  onSelectChat: (chatId: string) => void;
  onTogglePinChat: (chatId: string) => void;
  onRenameChat: (chatId: string, nextTitle: string) => void;
  onDeleteChat: (chatId: string) => void;
}

export function ChatList({
  chats,
  activeChatId,
  searchQuery,
  onSelectChat,
  onTogglePinChat,
  onRenameChat,
  onDeleteChat,
}: ChatListProps) {
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [isChatsExpanded, setIsChatsExpanded] = useState(true);
  const [isGroupedView, setIsGroupedView] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingChatId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingChatId]);

  const startRename = (chat: ChatThread) => {
    setEditingChatId(chat.id);
    setDraftTitle(chat.title);
  };

  const commitRename = (chatId: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameChat(chatId, trimmed);
    }
    setEditingChatId(null);
  };

  const cancelRename = () => {
    setEditingChatId(null);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredChats = normalizedQuery
    ? chats.filter((chat) => chat.title.toLowerCase().includes(normalizedQuery))
    : chats;

  // Keep pinned chats at the top
  const visibleChats = [
    ...filteredChats.filter((chat) => chat.isPinned),
    ...filteredChats.filter((chat) => !chat.isPinned),
  ];

  const pinnedChats = filteredChats.filter((chat) => chat.isPinned);
  const unpinnedChats = filteredChats.filter((chat) => !chat.isPinned);

  const groupedChats = [
    ...(pinnedChats.length > 0
      ? [{ groupKey: 'pinned', label: 'Pinned', items: pinnedChats }]
      : []),
    ...CHAT_GROUP_ORDER.map((groupKey) => ({
      groupKey,
      label: CHAT_GROUP_LABELS[groupKey],
      items: unpinnedChats.filter((chat) => chat.group === groupKey),
    })).filter((section) => section.items.length > 0),
  ];

  const renderChatRow = (chat: ChatThread) => {
    const isActive = chat.id === activeChatId;
    const isEditing = editingChatId === chat.id;

    return (
      <div
        key={chat.id}
        className={`group relative flex items-center justify-between gap-xs px-sm py-1.5 rounded-md transition-colors duration-state-change ${
          isActive
            ? 'bg-light-surface dark:bg-dark-surface'
            : 'hover:bg-light-surface dark:hover:bg-dark-surface'
        }`}
      >
        {isEditing ? (
          <input
            ref={renameInputRef}
            type="text"
            value={draftTitle}
            aria-label="Rename conversation"
            onChange={(event) => setDraftTitle(event.target.value)}
            onBlur={() => commitRename(chat.id)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitRename(chat.id);
              } else if (event.key === 'Escape') {
                event.preventDefault();
                cancelRename();
              }
            }}
            className="w-full px-xs py-0.5 rounded-xs bg-light-bg dark:bg-dark-bg border border-light-green dark:border-dark-green font-body text-body-md text-light-text dark:text-dark-text focus:outline-none"
          />
        ) : (
          <>
            <button
              type="button"
              onClick={() => onSelectChat(chat.id)}
              aria-current={isActive ? 'page' : undefined}
              className="flex-1 min-w-0 flex items-center gap-sm text-left font-body text-body-md text-light-text dark:text-dark-text focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green rounded-xs"
            >
              {chat.isPinned ? (
                <IconPin
                  size={13}
                  stroke={1.75}
                  className={`shrink-0 ${
                    isActive
                      ? 'text-light-green dark:text-dark-green'
                      : 'text-light-muted dark:text-dark-muted'
                  }`}
                  aria-hidden="true"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-state-change ${
                    isActive
                      ? 'bg-light-green dark:bg-dark-green border border-light-green dark:border-dark-green'
                      : 'border border-light-muted/70 dark:border-dark-muted/70'
                  }`}
                />
              )}
              <span className="truncate">{chat.title}</span>
            </button>

            <ChatItemMenu
              chatTitle={chat.title}
              isActive={isActive}
              isPinned={chat.isPinned}
              onTogglePin={() => onTogglePinChat(chat.id)}
              onStartRename={() => startRename(chat)}
              onDelete={() => onDeleteChat(chat.id)}
            />
          </>
        )}
      </div>
    );
  };

  return (
    <div className="px-sm py-xs flex flex-col gap-xs">
      <div className="flex items-center justify-between px-xs py-xs">
        <button
          type="button"
          onClick={() => setIsChatsExpanded((prev) => !prev)}
          aria-expanded={isChatsExpanded}
          className="inline-flex items-center gap-xs font-label text-label-sm text-light-text dark:text-dark-text hover:opacity-80 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green rounded-xs"
        >
          <span>Chats</span>
          <IconChevronDown
            size={14}
            stroke={1.75}
            className={`text-light-muted dark:text-dark-muted transition-transform duration-state-change ${
              isChatsExpanded ? '' : '-rotate-90'
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => setIsGroupedView((prev) => !prev)}
          aria-label={isGroupedView ? 'Show flat chat list' : 'Group chats by date'}
          aria-pressed={isGroupedView}
          title={isGroupedView ? 'Grouped by date' : 'Group by date'}
          className={`inline-flex items-center justify-center w-6 h-6 rounded-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green dark:focus-visible:ring-dark-green ${
            isGroupedView
              ? 'bg-light-surface dark:bg-dark-surface text-light-text dark:text-dark-text'
              : 'text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text hover:bg-light-surface dark:hover:bg-dark-surface'
          }`}
        >
          <IconFilter size={15} stroke={1.75} aria-hidden="true" />
        </button>
      </div>

      {isChatsExpanded && (
        <>
          {visibleChats.length > 0 ? (
            isGroupedView ? (
              <nav aria-label="Chat history" className="flex flex-col gap-md">
                {groupedChats.map((section) => (
                  <div key={section.groupKey}>
                    <p className="px-sm mb-xs font-label text-label-sm text-light-muted dark:text-dark-muted">
                      {section.label}
                    </p>
                    <div className="flex flex-col gap-xs">
                      {section.items.map(renderChatRow)}
                    </div>
                  </div>
                ))}
              </nav>
            ) : (
              <nav aria-label="Chat history" className="flex flex-col gap-0.5">
                {visibleChats.map(renderChatRow)}
              </nav>
            )
          ) : (
            <div className="py-xl text-center px-sm flex flex-col items-center">
              <IconMessageOff
                size={22}
                stroke={1.75}
                className="text-light-muted dark:text-dark-muted mb-xs"
                aria-hidden="true"
              />
              <p className="font-body text-body-md text-light-muted dark:text-dark-muted">
                {normalizedQuery ? 'No matching conversations' : 'No conversations yet'}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

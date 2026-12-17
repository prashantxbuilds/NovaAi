import { useEffect, useMemo, useState } from 'react';
import {
  IconArrowLeft,
  IconBooks,
  IconCheck,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconFileCode,
  IconFileText,
  IconPlus,
  IconSearch,
  IconSparkles,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import type { ChatThread, LibraryCategory, LibraryItem } from '../types/chat';

type LibraryFilterTab = 'all' | 'code' | 'document' | 'prompt';

interface LibraryModalProps {
  isOpen: boolean;
  chats: ChatThread[];
  customItems: LibraryItem[];
  onClose: () => void;
  onSaveItem: (item: {
    title: string;
    category: LibraryCategory;
    language?: string;
    content: string;
  }) => string;
  onDeleteItem: (item: LibraryItem) => void;
  onOpenChat: (chatId: string) => void;
  onUsePrompt: (promptText: string) => void;
}

const FILTER_TABS: { id: LibraryFilterTab; label: string }[] = [
  { id: 'all', label: 'All items' },
  { id: 'code', label: 'Code & files' },
  { id: 'document', label: 'Documents & notes' },
  { id: 'prompt', label: 'Saved prompts' },
];

function inferExtension(language?: string, category?: LibraryCategory): string {
  const lang = (language || '').toLowerCase();
  if (lang === 'typescript' || lang === 'ts') return 'ts';
  if (lang === 'javascript' || lang === 'js') return 'js';
  if (lang === 'sql') return 'sql';
  if (lang === 'json') return 'json';
  if (lang === 'python' || lang === 'py') return 'py';
  if (lang === 'markdown' || lang === 'md' || category === 'document') return 'md';
  return 'txt';
}

export function LibraryModal({
  isOpen,
  chats,
  customItems,
  onClose,
  onSaveItem,
  onDeleteItem,
  onOpenChat,
  onUsePrompt,
}: LibraryModalProps) {
  const [activeFilter, setActiveFilter] = useState<LibraryFilterTab>('all');
  const [searchText, setSearchText] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<LibraryCategory>('prompt');
  const [newLanguage, setNewLanguage] = useState('typescript');
  const [newContent, setNewContent] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSearchText('');
    setIsCreating(false);
    setSelectedItemId(null);
    setCopiedId(null);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const allItems = useMemo<LibraryItem[]>(() => {
    const chatDocs: LibraryItem[] = chats
      .filter((chat) => Boolean(chat.document))
      .map((chat) => {
        const doc = chat.document!;
        const isDoc =
          doc.language.toLowerCase() === 'markdown' || doc.language.toLowerCase() === 'text';
        return {
          id: `chat-doc-${chat.id}-${doc.id}`,
          title: doc.title,
          category: isDoc ? 'document' : 'code',
          language: doc.language,
          content: doc.content,
          updatedAt: chat.updatedAt,
          chatId: chat.id,
          chatTitle: chat.title,
          isCustom: false,
        };
      });

    return [...customItems, ...chatDocs];
  }, [chats, customItems]);

  if (!isOpen) return null;

  const query = searchText.trim().toLowerCase();
  const filteredItems = allItems.filter((item) => {
    if (activeFilter !== 'all' && item.category !== activeFilter) return false;
    if (!query) return true;
    return (
      item.title.toLowerCase().includes(query) ||
      item.content.toLowerCase().includes(query) ||
      (item.language ?? '').toLowerCase().includes(query) ||
      (item.chatTitle ?? '').toLowerCase().includes(query)
    );
  });

  const selectedItem = selectedItemId
    ? allItems.find((item) => item.id === selectedItemId) ?? null
    : null;

  const handleCopy = async (item: LibraryItem) => {
    try {
      await navigator.clipboard.writeText(item.content);
    } catch {
      // Ignore clipboard error
    }
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
  };

  const handleDownload = (item: LibraryItem) => {
    const ext = inferExtension(item.language, item.category);
    const baseName = item.title.includes('.')
      ? item.title
      : `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nova-item'}.${ext}`;
    const blob = new Blob([item.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = baseName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleSaveNew = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    const createdId = onSaveItem({
      title: newTitle.trim(),
      category: newCategory,
      language: newCategory === 'code' ? newLanguage.trim() || 'typescript' : undefined,
      content: newContent.trim(),
    });
    setNewTitle('');
    setNewContent('');
    setIsCreating(false);
    setActiveFilter('all');
    setSelectedItemId(createdId);
  };

  const renderCategoryIcon = (category: LibraryCategory) => {
    const props = { size: 15, stroke: 1.75, className: 'shrink-0', 'aria-hidden': true as const };
    switch (category) {
      case 'code':
        return <IconFileCode {...props} />;
      case 'document':
        return <IconFileText {...props} />;
      case 'prompt':
        return <IconSparkles {...props} />;
    }
  };

  const countForTab = (tabId: LibraryFilterTab) =>
    tabId === 'all' ? allItems.length : allItems.filter((item) => item.category === tabId).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="library-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-md bg-light-text/30 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="animate-fade-up w-full max-w-[920px] h-[min(680px,92dvh)] sm:h-[min(680px,88dvh)] min-h-0 rounded-xl bg-light-bg border border-light-border shadow-md overflow-hidden flex flex-col">
        {/* Compact Modal Header */}
        <div className="px-md sm:px-lg py-3 border-b border-light-border flex items-center justify-between shrink-0 bg-light-bg">
          <div className="flex items-center gap-sm">
            <h2 id="library-modal-title" className="text-[15px] font-semibold text-light-text">
              Your library
            </h2>
            <span className="text-[12px] text-light-muted tabular-nums">
              {allItems.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close library"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
          >
            <IconX size={17} stroke={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Left Navigation Column */}
          <aside className="md:w-[220px] shrink-0 p-sm border-b md:border-b-0 md:border-r border-light-border bg-light-bg flex flex-col gap-sm">
            <label className="relative flex items-center">
              <IconSearch
                size={14}
                stroke={1.75}
                className="text-light-muted absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchText}
                onChange={(event) => {
                  setSearchText(event.target.value);
                  setSelectedItemId(null);
                }}
                placeholder="Search library"
                aria-label="Search library"
                className="w-full pl-8 pr-sm h-9 sm:h-8 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setIsCreating(true);
                setSelectedItemId(null);
              }}
              className="flex items-center justify-center gap-xs h-9 sm:h-8 px-sm rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
            >
              <IconPlus size={14} stroke={2} aria-hidden="true" />
              <span>Save prompt or snippet</span>
            </button>

            <nav aria-label="Library categories" className="flex md:flex-col gap-1 md:gap-0.5 overflow-x-auto pb-0.5 md:pb-0">
              {FILTER_TABS.map((tab) => {
                const isSelected = !isCreating && activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setSelectedItemId(null);
                      setActiveFilter(tab.id);
                    }}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`shrink-0 flex items-center justify-between gap-sm px-sm py-2 md:py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green ${
                      isSelected
                        ? 'bg-light-surface text-light-text font-medium'
                        : 'text-light-muted hover:text-light-text hover:bg-light-surface/60'
                    }`}
                  >
                    <span className="flex items-center gap-sm">
                      {tab.id === 'all' ? (
                        <IconBooks size={15} stroke={1.75} aria-hidden="true" />
                      ) : (
                        renderCategoryIcon(tab.id)
                      )}
                      <span>{tab.label}</span>
                    </span>
                    <span className="text-[11px] text-light-muted tabular-nums">{countForTab(tab.id)}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Pane */}
          <div className="flex-1 overflow-y-auto px-md sm:px-xl py-md sm:py-lg">
            {isCreating ? (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">
                  Save to your library
                </h3>
                <p className="text-[12px] text-light-muted mb-md">
                  Store reusable prompts, code snippets, or reference notes for quick access.
                </p>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
                  <label htmlFor="lib-new-title" className="text-[13px] text-light-text">
                    Title
                  </label>
                  <input
                    id="lib-new-title"
                    type="text"
                    value={newTitle}
                    onChange={(event) => setNewTitle(event.target.value)}
                    placeholder="e.g. SQL Migration Prompt"
                    autoFocus
                    className="w-full sm:w-[300px] h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
                  />
                </div>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
                  <label htmlFor="lib-new-cat" className="text-[13px] text-light-text">
                    Type
                  </label>
                  <select
                    id="lib-new-cat"
                    value={newCategory}
                    onChange={(event) => setNewCategory(event.target.value as LibraryCategory)}
                    className="w-full sm:w-[300px] h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text focus:outline-none focus:ring-1 focus:ring-light-green"
                  >
                    <option value="prompt">Saved prompt</option>
                    <option value="code">Code &amp; file</option>
                    <option value="document">Document / note</option>
                  </select>
                </div>

                {newCategory === 'code' && (
                  <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
                    <label htmlFor="lib-new-lang" className="text-[13px] text-light-text">
                      Language
                    </label>
                    <input
                      id="lib-new-lang"
                      type="text"
                      value={newLanguage}
                      onChange={(event) => setNewLanguage(event.target.value)}
                      placeholder="typescript, sql, python..."
                      className="w-full sm:w-[300px] h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
                    />
                  </div>
                )}

                <div className="py-3 border-b border-light-border flex flex-col gap-xs">
                  <label htmlFor="lib-new-content" className="text-[13px] text-light-text">
                    Content
                  </label>
                  <textarea
                    id="lib-new-content"
                    rows={6}
                    value={newContent}
                    onChange={(event) => setNewContent(event.target.value)}
                    placeholder="Paste your prompt, code snippet, or note..."
                    className="w-full p-2.5 rounded-md bg-light-surface border border-light-border text-[13px] font-code text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green resize-none"
                  />
                </div>

                <div className="mt-md flex items-center justify-end gap-sm">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="px-3 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveNew}
                    disabled={!newTitle.trim() || !newContent.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90 disabled:opacity-40"
                  >
                    <IconCheck size={14} stroke={2} aria-hidden="true" />
                    <span>Save item</span>
                  </button>
                </div>
              </div>
            ) : selectedItem ? (
              <div className="flex flex-col h-full">
                <div className="flex flex-wrap items-center justify-between gap-sm pb-3 border-b border-light-border">
                  <div className="flex items-center gap-sm min-w-0">
                    <button
                      type="button"
                      onClick={() => setSelectedItemId(null)}
                      aria-label="Back to library list"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-light-surface border border-light-border text-light-text hover:border-light-muted shrink-0"
                    >
                      <IconArrowLeft size={14} stroke={1.75} aria-hidden="true" />
                    </button>
                    <div className="min-w-0">
                      <h3 className="text-[14px] font-semibold text-light-text truncate">
                        {selectedItem.title}
                      </h3>
                      <p className="text-[12px] text-light-muted truncate">
                        {selectedItem.language
                          ? `${selectedItem.language} · `
                          : selectedItem.category === 'prompt'
                            ? 'Saved prompt'
                            : 'Document'}
                        {selectedItem.chatTitle ? `From: ${selectedItem.chatTitle}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-xs">
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedItem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted"
                    >
                      {copiedId === selectedItem.id ? (
                        <>
                          <IconCheck size={13} stroke={2} className="text-light-green" aria-hidden="true" />
                          <span className="text-light-green">Copied</span>
                        </>
                      ) : (
                        <>
                          <IconCopy size={13} stroke={1.75} aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownload(selectedItem)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted"
                    >
                      <IconDownload size={13} stroke={1.75} aria-hidden="true" />
                      <span>Download</span>
                    </button>

                    {selectedItem.category === 'prompt' ? (
                      <button
                        type="button"
                        onClick={() => {
                          onUsePrompt(selectedItem.content);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90"
                      >
                        <IconSparkles size={13} stroke={1.75} aria-hidden="true" />
                        <span>Use in chat</span>
                      </button>
                    ) : (
                      selectedItem.chatId && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenChat(selectedItem.chatId!);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted"
                        >
                          <IconExternalLink size={13} stroke={1.75} aria-hidden="true" />
                          <span>Open chat</span>
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onDeleteItem(selectedItem);
                        setSelectedItemId(null);
                      }}
                      aria-label={`Delete ${selectedItem.title}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-light-surface border border-light-border text-light-red hover:border-light-red/40"
                    >
                      <IconTrash size={14} stroke={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-md flex-1 overflow-y-auto rounded-lg bg-light-surface border border-light-border p-md">
                  <pre
                    className={`whitespace-pre-wrap break-words text-light-text ${
                      selectedItem.category === 'prompt'
                        ? 'font-body text-[13px] leading-relaxed'
                        : 'font-code text-[12px] leading-relaxed'
                    }`}
                  >
                    {selectedItem.content}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="flex items-center justify-between gap-md mb-2">
                  <h3 className="text-[14px] font-semibold text-light-text">
                    {FILTER_TABS.find((t) => t.id === activeFilter)?.label ?? 'All items'}
                  </h3>
                  <span className="text-[12px] text-light-muted">
                    {filteredItems.length} item{filteredItems.length === 1 ? '' : 's'}
                  </span>
                </div>

                {filteredItems.length > 0 ? (
                  <div className="flex flex-col border-t border-light-border">
                    {filteredItems.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedItemId(item.id)}
                          className="flex items-start gap-sm min-w-0 flex-1 text-left group"
                        >
                          <span className="mt-0.5 text-light-muted shrink-0">
                            {renderCategoryIcon(item.category)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-xs min-w-0">
                              <span className="text-[13px] font-medium text-light-text group-hover:underline truncate">
                                {item.title}
                              </span>
                              {item.language && (
                                <span className="text-[11px] font-code text-light-muted shrink-0">
                                  · {item.language}
                                </span>
                              )}
                            </div>
                            <p className="text-[12px] text-light-muted truncate mt-0.5">
                              {item.chatTitle
                                ? `From chat: ${item.chatTitle}`
                                : item.content.slice(0, 90)}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-xs shrink-0 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleCopy(item)}
                            className="px-2.5 py-1 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text hover:border-light-muted"
                          >
                            {copiedId === item.id ? 'Copied' : 'Copy'}
                          </button>
                          {item.category === 'prompt' ? (
                            <button
                              type="button"
                              onClick={() => {
                                onUsePrompt(item.content);
                                onClose();
                              }}
                              className="px-2.5 py-1 rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90"
                            >
                              Use
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedItemId(item.id)}
                              className="px-2.5 py-1 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text hover:border-light-muted"
                            >
                              View
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-xl text-center border-t border-light-border">
                    <p className="text-[13px] text-light-muted">
                      {searchText.trim()
                        ? 'No library items match your search.'
                        : 'No items in this category yet.'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

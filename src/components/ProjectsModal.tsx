import { useEffect, useState } from 'react';
import {
  IconArrowRight,
  IconBox,
  IconCheck,
  IconFolderPlus,
  IconMessage,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '@tabler/icons-react';
import type { ChatThread, ProjectItem } from '../types/chat';

interface ProjectsModalProps {
  isOpen: boolean;
  projects: ProjectItem[];
  chats: ChatThread[];
  onClose: () => void;
  onCreateProject: (data: { name: string; description: string; instructions: string }) => string;
  onUpdateProject: (projectId: string, updates: Partial<ProjectItem>) => void;
  onDeleteProject: (projectId: string) => void;
  onAddChatToProject: (projectId: string, chatId: string) => void;
  onRemoveChatFromProject: (projectId: string, chatId: string) => void;
  onOpenChat: (chatId: string) => void;
  onStartChatInProject: (project: ProjectItem) => void;
}

export function ProjectsModal({
  isOpen,
  projects,
  chats,
  onClose,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onAddChatToProject,
  onRemoveChatFromProject,
  onOpenChat,
  onStartChatInProject,
}: ProjectsModalProps) {
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<'all' | string>('all');
  const [isCreating, setIsCreating] = useState(false);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newInstructions, setNewInstructions] = useState('');

  // Edit state for selected project
  const [draftName, setDraftName] = useState('');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftInstructions, setDraftInstructions] = useState('');
  const [chatToLinkId, setChatToLinkId] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedProject =
    selectedId !== 'all' ? projects.find((project) => project.id === selectedId) ?? null : null;

  useEffect(() => {
    if (!isOpen) return;
    setSearchText('');
    setIsCreating(false);
    setConfirmDeleteId(null);
    setSavedNotice(false);
    setChatToLinkId('');

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (selectedProject) {
      setDraftName(selectedProject.name);
      setDraftDescription(selectedProject.description);
      setDraftInstructions(selectedProject.instructions);
      setConfirmDeleteId(null);
      setChatToLinkId('');
    }
  }, [selectedProject]);

  if (!isOpen) return null;

  const flashSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  };

  const normalizedQuery = searchText.trim().toLowerCase();
  const filteredProjects = normalizedQuery
    ? projects.filter(
        (project) =>
          project.name.toLowerCase().includes(normalizedQuery) ||
          project.description.toLowerCase().includes(normalizedQuery),
      )
    : projects;

  const handleCreateSubmit = () => {
    const trimmedName = newName.trim();
    if (!trimmedName) return;
    const createdId = onCreateProject({
      name: trimmedName,
      description: newDescription.trim() || 'Focused workspace for related chats and notes.',
      instructions: newInstructions.trim(),
    });
    setNewName('');
    setNewDescription('');
    setNewInstructions('');
    setIsCreating(false);
    setSelectedId(createdId);
    flashSaved();
  };

  const commitProjectField = (field: 'name' | 'description' | 'instructions', value: string) => {
    if (!selectedProject) return;
    const trimmed = value.trim();
    if (field === 'name') {
      if (!trimmed) {
        setDraftName(selectedProject.name);
        return;
      }
      if (trimmed !== selectedProject.name) {
        onUpdateProject(selectedProject.id, { name: trimmed });
        flashSaved();
      }
    } else if (field === 'description') {
      if (trimmed !== selectedProject.description) {
        onUpdateProject(selectedProject.id, { description: trimmed });
        flashSaved();
      }
    } else if (field === 'instructions') {
      if (trimmed !== selectedProject.instructions) {
        onUpdateProject(selectedProject.id, { instructions: trimmed });
        flashSaved();
      }
    }
  };

  const linkedChats = selectedProject
    ? chats.filter((chat) => selectedProject.chatIds.includes(chat.id))
    : [];
  const availableChatsToLink = selectedProject
    ? chats.filter((chat) => !selectedProject.chatIds.includes(chat.id))
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="projects-modal-title"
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
            <h2 id="projects-modal-title" className="text-[15px] font-semibold text-light-text">
              Projects
            </h2>
            <span className="text-[12px] text-light-muted tabular-nums">
              {projects.length}
            </span>
            {savedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-light-green"
              >
                <IconCheck size={13} stroke={2} aria-hidden="true" />
                <span>Saved</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close projects"
            className="inline-flex items-center justify-center w-9 h-9 sm:w-8 sm:h-8 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
          >
            <IconX size={17} stroke={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 flex flex-col md:flex-row min-h-0">
          {/* Left Navigation Column */}
          <aside className="md:w-[220px] shrink-0 p-sm border-b md:border-b-0 md:border-r border-light-border bg-light-bg flex flex-col gap-sm max-h-[185px] md:max-h-none">
            <label className="relative flex items-center shrink-0">
              <IconSearch
                size={14}
                stroke={1.75}
                className="text-light-muted absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search projects"
                aria-label="Search projects"
                className="w-full pl-8 pr-sm h-9 sm:h-8 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setIsCreating(true);
                setConfirmDeleteId(null);
              }}
              className="shrink-0 flex items-center justify-center gap-xs h-9 sm:h-8 px-sm rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green"
            >
              <IconPlus size={14} stroke={2} aria-hidden="true" />
              <span>New project</span>
            </button>

            <nav
              aria-label="Projects list"
              className="flex md:flex-col gap-1 md:gap-0.5 overflow-x-auto md:overflow-y-auto min-h-0 pb-0.5 md:pb-0"
            >
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setSelectedId('all');
                }}
                aria-current={!isCreating && selectedId === 'all' ? 'page' : undefined}
                className={`shrink-0 flex items-center justify-between gap-sm px-sm py-2 md:py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green ${
                  !isCreating && selectedId === 'all'
                    ? 'bg-light-surface text-light-text font-medium'
                    : 'text-light-muted hover:text-light-text hover:bg-light-surface/60'
                }`}
              >
                <span className="flex items-center gap-sm">
                  <IconBox size={15} stroke={1.75} aria-hidden="true" />
                  <span>All projects</span>
                </span>
                <span className="text-[11px] text-light-muted tabular-nums">{projects.length}</span>
              </button>

              {filteredProjects.map((project) => {
                const isSelected = !isCreating && selectedId === project.id;
                const linkedCount = chats.filter((c) => project.chatIds.includes(c.id)).length;
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setSelectedId(project.id);
                    }}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`shrink-0 flex items-center justify-between gap-xs px-sm py-2 md:py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-light-green ${
                      isSelected
                        ? 'bg-light-surface text-light-text font-medium'
                        : 'text-light-muted hover:text-light-text hover:bg-light-surface/60'
                    }`}
                  >
                    <span className="truncate max-w-[140px] md:max-w-none">{project.name}</span>
                    <span className="text-[11px] text-light-muted shrink-0 tabular-nums">{linkedCount}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Content Pane */}
          <div className="flex-1 overflow-y-auto px-md sm:px-xl py-md sm:py-lg">
            {isCreating ? (
              <div className="flex flex-col">
                <h3 className="text-[14px] font-semibold text-light-text mb-2">Create project</h3>
                <p className="text-[12px] text-light-muted mb-md">
                  Group related chats and shared instructions in one organized space.
                </p>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
                  <label htmlFor="new-project-name" className="text-[13px] text-light-text">
                    Project name
                  </label>
                  <input
                    id="new-project-name"
                    type="text"
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="e.g. API v2 Migration"
                    autoFocus
                    className="w-full sm:w-[300px] h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
                  />
                </div>

                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm">
                  <label htmlFor="new-project-desc" className="text-[13px] text-light-text">
                    Description
                  </label>
                  <input
                    id="new-project-desc"
                    type="text"
                    value={newDescription}
                    onChange={(event) => setNewDescription(event.target.value)}
                    placeholder="Short goal or scope"
                    className="w-full sm:w-[300px] h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green"
                  />
                </div>

                <div className="py-3 border-b border-light-border flex flex-col gap-xs">
                  <label htmlFor="new-project-inst" className="text-[13px] text-light-text">
                    Custom instructions
                  </label>
                  <textarea
                    id="new-project-inst"
                    rows={4}
                    value={newInstructions}
                    onChange={(event) => setNewInstructions(event.target.value)}
                    placeholder="Optional guidelines Nova should follow in this project's chats..."
                    className="w-full p-2.5 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green resize-none"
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
                    onClick={handleCreateSubmit}
                    disabled={!newName.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90 disabled:opacity-40"
                  >
                    <IconFolderPlus size={14} stroke={1.75} aria-hidden="true" />
                    <span>Create project</span>
                  </button>
                </div>
              </div>
            ) : selectedProject ? (
              <div className="flex flex-col">
                <div className="flex flex-wrap items-center justify-between gap-sm mb-2">
                  <h3 className="text-[14px] font-semibold text-light-text">Project details</h3>
                  <button
                    type="button"
                    onClick={() => {
                      onStartChatInProject(selectedProject);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary text-[12px] font-medium hover:opacity-90 transition-opacity duration-state-change"
                  >
                    <IconPlus size={13} stroke={2} aria-hidden="true" />
                    <span>New chat in project</span>
                  </button>
                </div>

                {/* Project Name */}
                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <label htmlFor="edit-project-name" className="text-[13px] text-light-text">
                    Project name
                  </label>
                  <input
                    id="edit-project-name"
                    type="text"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    onBlur={() => commitProjectField('name', draftName)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') event.currentTarget.blur();
                    }}
                    className="w-full sm:w-[280px] h-9 sm:h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text focus:outline-none focus:ring-1 focus:ring-light-green"
                  />
                </div>

                {/* Project Description */}
                <div className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <label htmlFor="edit-project-desc" className="text-[13px] text-light-text">
                    Description
                  </label>
                  <input
                    id="edit-project-desc"
                    type="text"
                    value={draftDescription}
                    onChange={(event) => setDraftDescription(event.target.value)}
                    onBlur={() => commitProjectField('description', draftDescription)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') event.currentTarget.blur();
                    }}
                    className="w-full sm:w-[280px] h-9 sm:h-8 px-3 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text focus:outline-none focus:ring-1 focus:ring-light-green"
                  />
                </div>

                {/* Project Instructions */}
                <div className="py-3 border-b border-light-border flex flex-col gap-xs">
                  <label htmlFor="edit-project-inst" className="text-[13px] text-light-text">
                    Custom instructions
                  </label>
                  <textarea
                    id="edit-project-inst"
                    rows={3}
                    value={draftInstructions}
                    onChange={(event) => setDraftInstructions(event.target.value)}
                    onBlur={() => commitProjectField('instructions', draftInstructions)}
                    placeholder="Add instructions for conversations inside this project..."
                    className="w-full p-2.5 rounded-md bg-light-surface border border-light-border text-[13px] text-light-text placeholder:text-light-muted focus:outline-none focus:ring-1 focus:ring-light-green resize-none"
                  />
                </div>

                {/* Linked Chats Section */}
                <div className="mt-lg pt-xs flex flex-col gap-sm">
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <h4 className="text-[14px] font-semibold text-light-text">
                      Chats in this project ({linkedChats.length})
                    </h4>

                    {availableChatsToLink.length > 0 && (
                      <div className="flex items-center gap-xs">
                        <select
                          aria-label="Select chat to add to project"
                          value={chatToLinkId}
                          onChange={(event) => setChatToLinkId(event.target.value)}
                          className="h-8 px-2.5 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text max-w-[180px] focus:outline-none focus:ring-1 focus:ring-light-green"
                        >
                          <option value="">Add existing chat...</option>
                          {availableChatsToLink.map((chat) => (
                            <option key={chat.id} value={chat.id}>
                              {chat.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!chatToLinkId}
                          onClick={() => {
                            if (!chatToLinkId) return;
                            onAddChatToProject(selectedProject.id, chatToLinkId);
                            setChatToLinkId('');
                            flashSaved();
                          }}
                          className="h-8 px-2.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted disabled:opacity-40"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  {linkedChats.length > 0 ? (
                    <div className="flex flex-col border-t border-light-border">
                      {linkedChats.map((chat) => (
                        <div
                          key={chat.id}
                          className="py-2.5 border-b border-light-border flex items-center justify-between gap-md"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onOpenChat(chat.id);
                              onClose();
                            }}
                            className="flex items-center gap-sm min-w-0 text-left group"
                          >
                            <IconMessage
                              size={15}
                              stroke={1.75}
                              className="text-light-muted shrink-0"
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-[13px] text-light-text group-hover:underline truncate">
                                {chat.title}
                              </p>
                              <p className="text-[12px] text-light-muted">
                                {chat.messages.length} message
                                {chat.messages.length === 1 ? '' : 's'}
                              </p>
                            </div>
                          </button>

                          <div className="flex items-center gap-xs shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onOpenChat(chat.id);
                                onClose();
                              }}
                              className="px-2.5 py-1 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text hover:border-light-muted"
                            >
                              Open
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onRemoveChatFromProject(selectedProject.id, chat.id);
                                flashSaved();
                              }}
                              aria-label={`Remove ${chat.title} from project`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-light-muted hover:text-light-red hover:bg-light-surface"
                            >
                              <IconX size={14} stroke={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-3 text-[12px] text-light-muted border-t border-light-border">
                      No chats linked yet. Start a new chat or add an existing conversation above.
                    </p>
                  )}
                </div>

                {/* Danger row */}
                <div className="mt-lg py-3 border-t border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md">
                  <div>
                    <p className="text-[13px] text-light-text">Delete project</p>
                    <p className="text-[12px] text-light-muted">
                      Removes this project folder without deleting your chats.
                    </p>
                  </div>
                  {confirmDeleteId === selectedProject.id ? (
                    <div className="flex items-center gap-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteProject(selectedProject.id);
                          setConfirmDeleteId(null);
                          setSelectedId('all');
                        }}
                        className="px-2.5 py-1.5 rounded-md bg-light-red text-light-on-primary text-[12px] font-medium"
                      >
                        Confirm delete
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedProject.id)}
                      className="self-start sm:self-auto shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-red hover:border-light-red/40"
                    >
                      <IconTrash size={13} stroke={1.75} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="flex items-center justify-between gap-md mb-2">
                  <h3 className="text-[14px] font-semibold text-light-text">All projects</h3>
                  <button
                    type="button"
                    onClick={() => setIsCreating(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-light-surface border border-light-border text-[12px] font-medium text-light-text hover:border-light-muted"
                  >
                    <IconPlus size={13} stroke={2} aria-hidden="true" />
                    <span>Create</span>
                  </button>
                </div>

                {filteredProjects.length > 0 ? (
                  <div className="flex flex-col border-t border-light-border">
                    {filteredProjects.map((project) => {
                      const linkedCount = chats.filter((c) => project.chatIds.includes(c.id)).length;
                      return (
                        <div
                          key={project.id}
                          className="py-3 border-b border-light-border flex flex-col sm:flex-row sm:items-center justify-between gap-sm sm:gap-md"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedId(project.id)}
                            className="min-w-0 flex-1 text-left group"
                          >
                            <div className="flex items-center gap-xs min-w-0">
                              <span className="text-[13px] font-medium text-light-text group-hover:underline truncate">
                                {project.name}
                              </span>
                              <span className="text-[11px] text-light-muted shrink-0 tabular-nums">
                                · {linkedCount} chat{linkedCount === 1 ? '' : 's'}
                              </span>
                            </div>
                            <p className="text-[12px] text-light-muted truncate mt-0.5">
                              {project.description}
                            </p>
                          </button>

                          <div className="flex items-center gap-xs shrink-0 self-end sm:self-auto">
                            <button
                              type="button"
                              onClick={() => {
                                onStartChatInProject(project);
                                onClose();
                              }}
                              className="px-2.5 py-1 rounded-md bg-light-surface border border-light-border text-[12px] text-light-text hover:border-light-muted"
                            >
                              New chat
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedId(project.id)}
                              aria-label={`Open ${project.name}`}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-md text-light-muted hover:text-light-text hover:bg-light-surface"
                            >
                              <IconArrowRight size={15} stroke={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-xl text-center border-t border-light-border">
                    <p className="text-[13px] text-light-muted">
                      {searchText.trim()
                        ? 'No projects match your search.'
                        : 'No projects yet. Create one to organize your chats.'}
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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IconBell, IconBox, IconX } from '@tabler/icons-react';
import { AssistantMessage } from './components/AssistantMessage';
import { AuthPage } from './components/AuthPage';
import { EmptyState } from './components/EmptyState';
import { ErrorState } from './components/ErrorState';
import { InputPill } from './components/InputPill';
import { LibraryModal } from './components/LibraryModal';
import { OfflineBanner } from './components/OfflineBanner';
import { ProjectsModal } from './components/ProjectsModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { SplashScreen } from './components/SplashScreen';
import { StreamingState } from './components/StreamingState';
import { ThinkingState } from './components/ThinkingState';
import { TopBar } from './components/TopBar';
import { UserMessage } from './components/UserMessage';
import { VoiceModeModal } from './components/VoiceModeModal';
import { WelcomeModal } from './components/WelcomeModal';
import { DEFAULT_APP_SETTINGS, MOCK_SUGGESTIONS } from './data/mockData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useTheme } from './hooks/useTheme';
import {
  clearAllChatsApi,
  createChatMessageApi,
  createLibraryItemApi,
  createProjectApi,
  deleteChatApi,
  deleteLibraryItemApi,
  deleteProjectApi,
  editUserMessageApi,
  fetchWorkspaceApi,
  generateGeminiTitleApi,
  getAuthToken,
  loginAccount,
  saveAssistantPartialApi,
  setAuthToken,
  signUpAccount,
  streamGeminiReplyApi,
  updateChatApi,
  updateMessageFeedbackApi,
  updateProfileApi,
  updateProjectApi,
  updateSettingsApi,
  type AuthResponse,
  type WorkspacePayload,
} from './lib/api';
import type {
  AppSettings,
  ChatMessage,
  ChatThread,
  LibraryCategory,
  LibraryItem,
  MessageFeedback,
  ProjectItem,
  ReplyStatus,
  UserProfile,
} from './types/chat';

type AuthView = 'splash' | 'login' | 'signup' | 'app';

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function playSoftCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 260);
  } catch {
    // Ignore audio context restriction errors
  }
}

export default function App() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { isOnline, checkConnection } = useOnlineStatus();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [authView, setAuthView] = useState<AuthView>('splash');
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);

  const [chats, setChats] = useState<ChatThread[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [customLibraryItems, setCustomLibraryItems] = useState<LibraryItem[]>([]);

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [activeProjectDraftId, setActiveProjectDraftId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false);
  const [alertBanner, setAlertBanner] = useState<string | null>(null);

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(false);
  const [chatHistoryStack, setChatHistoryStack] = useState<(string | null)[]>([null]);
  const [chatHistoryIndex, setChatHistoryIndex] = useState(0);

  const [inputValue, setInputValue] = useState('');
  const [isVoiceModeOpen, setIsVoiceModeOpen] = useState(false);
  const [dictationLanguage, setDictationLanguage] = useState<'en-US' | 'hi-IN'>('en-US');
  const [replyStatus, setReplyStatus] = useState<ReplyStatus>('idle');
  const [streamingText, setStreamingText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingChatId, setPendingChatId] = useState<string | null>(null);
  const [lastPromptForRetry, setLastPromptForRetry] = useState<{
    chatId: string;
    prompt: string;
    projectId?: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
  } | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const alertTimerRef = useRef<number | null>(null);
  const streamingBufferRef = useRef<string>('');
  const threadEndRef = useRef<HTMLDivElement>(null);

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) ?? null,
    [chats, activeChatId],
  );

  const activeDraftProject = useMemo(
    () =>
      activeProjectDraftId
        ? projects.find((project) => project.id === activeProjectDraftId) ?? null
        : null,
    [activeProjectDraftId, projects],
  );

  const isGenerating = replyStatus === 'thinking' || replyStatus === 'streaming';
  const showActiveGeneration = pendingChatId !== null && pendingChatId === activeChatId;

  const triggerCompletionAlert = useCallback((message = 'Nova finished responding') => {
    playSoftCompletionChime();
    setAlertBanner(message);
    if (alertTimerRef.current !== null) {
      window.clearTimeout(alertTimerRef.current);
    }
    alertTimerRef.current = window.setTimeout(() => {
      setAlertBanner(null);
      alertTimerRef.current = null;
    }, 2800);
  }, []);

  const clearGenerationTimers = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearGenerationTimers();
      if (alertTimerRef.current !== null) {
        window.clearTimeout(alertTimerRef.current);
      }
    };
  }, [clearGenerationTimers]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setIsDesktopSidebarCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // If the browser goes offline mid-generation, transition cleanly to ErrorState.
  useEffect(() => {
    if (!isOnline && isGenerating) {
      clearGenerationTimers();
      setReplyStatus('error');
      setErrorMessage('Connection lost while generating a response. Reconnect and try again.');
    }
  }, [isOnline, isGenerating, clearGenerationTimers]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat?.messages.length, replyStatus, streamingText]);

  const startGeminiGeneration = useCallback(
    async (
      chatId: string,
      prompt: string,
      history: Array<{ role: 'user' | 'assistant'; content: string }>,
      options?: { projectId?: string; regenerateMessageId?: string },
    ) => {
      clearGenerationTimers();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setPendingChatId(chatId);
      setLastPromptForRetry({
        chatId,
        prompt,
        projectId: options?.projectId,
        history,
      });
      setErrorMessage(null);
      setStreamingText('');
      streamingBufferRef.current = '';

      if (!navigator.onLine) {
        setReplyStatus('error');
        setErrorMessage('Could not generate a response. Check your connection and try again.');
        return;
      }

      setReplyStatus('thinking');

      try {
        await streamGeminiReplyApi({
          chatId,
          prompt,
          history,
          projectId: options?.projectId,
          regenerateMessageId: options?.regenerateMessageId,
          signal: controller.signal,
          onDelta: (accumulatedText) => {
            setReplyStatus('streaming');
            streamingBufferRef.current = accumulatedText;
            setStreamingText(accumulatedText);
          },
          onDone: ({ message, document }) => {
            setChats((prev) =>
              prev.map((chat) =>
                chat.id === chatId
                  ? {
                      ...chat,
                      updatedAt: message.createdAt,
                      messages: [...chat.messages, message],
                      document: document ?? chat.document,
                    }
                  : chat,
              ),
            );
            setStreamingText('');
            streamingBufferRef.current = '';
            setReplyStatus('idle');
            setPendingChatId(null);
            setLastPromptForRetry(null);
            abortControllerRef.current = null;
            if (appSettings.responseAlerts) {
              triggerCompletionAlert();
            }
          },
        });
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setReplyStatus('error');
        setStreamingText('');
        streamingBufferRef.current = '';
        abortControllerRef.current = null;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Could not generate a response. Please try again.',
        );
      }
    },
    [appSettings.responseAlerts, clearGenerationTimers, triggerCompletionAlert],
  );

  const handleStopGeneration = useCallback(() => {
    if (!isGenerating) return;
    clearGenerationTimers();

    const partial = streamingBufferRef.current.trim();
    if (partial && pendingChatId) {
      const partialMessage: ChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: partial,
        createdAt: new Date().toISOString(),
      };
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === pendingChatId
            ? {
                ...chat,
                updatedAt: partialMessage.createdAt,
                messages: [...chat.messages, partialMessage],
              }
            : chat,
        ),
      );
      void saveAssistantPartialApi(pendingChatId, partialMessage).catch(() => {});
    }

    setStreamingText('');
    streamingBufferRef.current = '';
    setReplyStatus('idle');
    setPendingChatId(null);
  }, [clearGenerationTimers, isGenerating, pendingChatId]);

  const sendPrompt = useCallback(
    async (rawPrompt: string, attachmentLabel?: string) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed && !attachmentLabel) return;
      if (!isOnline) return;

      const content = trimmed || `Shared ${attachmentLabel?.toLowerCase() ?? 'attachment'}`;
      const now = new Date().toISOString();
      const userMessage: ChatMessage = {
        id: `msg-${Date.now()}-user`,
        role: 'user',
        content,
        createdAt: now,
        attachmentLabel,
      };

      const emailPrefix = currentUser?.email ? `${currentUser.email.toLowerCase()}:` : '';
      let targetChatId = activeChatId;
      let targetProjectId = activeProjectDraftId ?? undefined;
      let chatTitle = 'New conversation';
      let isNewTitleNeeded = false;
      let historyForGemini: Array<{ role: 'user' | 'assistant'; content: string }> = [];

      if (!targetChatId) {
        const newChatId = `${emailPrefix}chat-${Date.now()}`;
        const quickTitle = content.slice(0, 48).trim() || 'New conversation';
        chatTitle = quickTitle;
        isNewTitleNeeded = true;

        const newChat: ChatThread = {
          id: newChatId,
          title: quickTitle,
          group: 'today',
          updatedAt: now,
          projectId: targetProjectId,
          messages: [userMessage],
        };
        setChats((prev) => [newChat, ...prev]);

        if (targetProjectId) {
          const targetProject = projects.find((p) => p.id === targetProjectId);
          if (targetProject) {
            const updatedProj: ProjectItem = {
              ...targetProject,
              updatedAt: now,
              chatIds: [newChatId, ...targetProject.chatIds],
            };
            setProjects((prev) =>
              prev.map((proj) => (proj.id === targetProjectId ? updatedProj : proj)),
            );
            void updateProjectApi(updatedProj).catch(() => {});
          }
          setActiveProjectDraftId(null);
        }

        setActiveChatId(newChatId);
        targetChatId = newChatId;
        historyForGemini = [{ role: 'user', content }];
      } else {
        const existingChat = chats.find((c) => c.id === targetChatId);
        const prevMessages = existingChat?.messages ?? [];
        isNewTitleNeeded = prevMessages.length === 0;
        chatTitle = isNewTitleNeeded
          ? content.slice(0, 48).trim() || 'New conversation'
          : existingChat?.title ?? 'New conversation';
        targetProjectId = existingChat?.projectId ?? targetProjectId;
        historyForGemini = [
          ...prevMessages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content },
        ];

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === targetChatId
              ? {
                  ...chat,
                  title: isNewTitleNeeded ? chatTitle : chat.title,
                  group: 'today',
                  updatedAt: now,
                  messages: [...chat.messages, userMessage],
                }
              : chat,
          ),
        );
      }

      setInputValue('');

      try {
        await createChatMessageApi({
          id: targetChatId,
          title: chatTitle,
          group: 'today',
          projectId: targetProjectId,
          updatedAt: now,
          message: userMessage,
        });
      } catch (err) {
        setReplyStatus('error');
        setPendingChatId(targetChatId);
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to save your message before sending.',
        );
        return;
      }

      if (isNewTitleNeeded) {
        void generateGeminiTitleApi(targetChatId, content)
          .then((aiTitle) => {
            setChats((prev) =>
              prev.map((c) => (c.id === targetChatId ? { ...c, title: aiTitle } : c)),
            );
          })
          .catch(() => {});
      }

      void startGeminiGeneration(targetChatId, content, historyForGemini, {
        projectId: targetProjectId,
      });
    },
    [
      activeChatId,
      activeProjectDraftId,
      chats,
      currentUser?.email,
      isOnline,
      projects,
      startGeminiGeneration,
    ],
  );

  const handleSendFromComposer = (attachmentLabel?: string) => {
    void sendPrompt(inputValue, attachmentLabel);
  };

  const pushHistoryEntry = useCallback(
    (nextChatId: string | null) => {
      setChatHistoryStack((prev) => {
        const truncated = prev.slice(0, chatHistoryIndex + 1);
        if (truncated[truncated.length - 1] === nextChatId) {
          return truncated;
        }
        const nextStack = [...truncated, nextChatId];
        setChatHistoryIndex(nextStack.length - 1);
        return nextStack;
      });
    },
    [chatHistoryIndex],
  );

  const handleNewChat = () => {
    clearGenerationTimers();
    setReplyStatus('idle');
    setStreamingText('');
    setErrorMessage(null);
    setPendingChatId(null);
    setActiveProjectDraftId(null);
    setActiveChatId(null);
    pushHistoryEntry(null);
  };

  const handleSelectChat = (chatId: string) => {
    setActiveProjectDraftId(null);
    if (chatId !== activeChatId) {
      setActiveChatId(chatId);
      pushHistoryEntry(chatId);
    }
  };

  const handleGoBack = useCallback(() => {
    if (chatHistoryIndex <= 0) return;
    const targetIndex = chatHistoryIndex - 1;
    setChatHistoryIndex(targetIndex);
    setActiveChatId(chatHistoryStack[targetIndex] ?? null);
  }, [chatHistoryIndex, chatHistoryStack]);

  const handleGoForward = useCallback(() => {
    if (chatHistoryIndex >= chatHistoryStack.length - 1) return;
    const targetIndex = chatHistoryIndex + 1;
    setChatHistoryIndex(targetIndex);
    setActiveChatId(chatHistoryStack[targetIndex] ?? null);
  }, [chatHistoryIndex, chatHistoryStack]);

  const handleRenameChat = (chatId: string, nextTitle: string) => {
    setChats((prev) =>
      prev.map((chat) => (chat.id === chatId ? { ...chat, title: nextTitle } : chat)),
    );
    void updateChatApi(chatId, { title: nextTitle }).catch(() => {});
  };

  const handleTogglePinChat = useCallback(
    (chatId: string) => {
      const target = chats.find((c) => c.id === chatId);
      const nextPinned = !target?.isPinned;
      setChats((prev) =>
        prev.map((chat) => (chat.id === chatId ? { ...chat, isPinned: nextPinned } : chat)),
      );
      void updateChatApi(chatId, { isPinned: nextPinned }).catch(() => {});
    },
    [chats],
  );

  const handleDeleteChat = (chatId: string) => {
    if (pendingChatId === chatId) {
      clearGenerationTimers();
      setReplyStatus('idle');
      setStreamingText('');
      setErrorMessage(null);
      setPendingChatId(null);
    }

    setChats((prev) => {
      const remaining = prev.filter((chat) => chat.id !== chatId);
      if (activeChatId === chatId) {
        setActiveChatId(remaining[0]?.id ?? null);
      }
      return remaining;
    });
    setProjects((prev) =>
      prev.map((proj) => {
        if (!proj.chatIds.includes(chatId)) return proj;
        const updated = { ...proj, chatIds: proj.chatIds.filter((id) => id !== chatId) };
        void updateProjectApi(updated).catch(() => {});
        return updated;
      }),
    );
    void deleteChatApi(chatId).catch(() => {});
  };

  const handleUpdateProfile = useCallback((updates: Partial<UserProfile>) => {
    setCurrentUser((prev) => {
      if (!prev) return prev;
      const nextName = updates.name ?? prev.name;
      return {
        ...prev,
        ...updates,
        name: nextName,
        initials: computeInitials(nextName),
      };
    });
    void updateProfileApi({
      name: updates.name,
      nickname: updates.nickname,
      avatarUrl: updates.avatarUrl,
      greetByName: updates.greetByName,
    }).catch(() => {});
  }, []);

  const handleUpdateAppSettings = useCallback((updates: Partial<AppSettings>) => {
    setAppSettings((prev) => ({ ...prev, ...updates }));
    if (updates.enableVoiceMode === false) {
      setIsVoiceModeOpen(false);
    }
    void updateSettingsApi(updates).catch(() => {});
  }, []);

  const handleExportChats = useCallback(() => {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), chats }, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `nova-chats-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, [chats]);

  const handleClearAllChats = useCallback(() => {
    clearGenerationTimers();
    setReplyStatus('idle');
    setStreamingText('');
    setErrorMessage(null);
    setPendingChatId(null);
    setChats([]);
    setProjects((prev) => prev.map((proj) => ({ ...proj, chatIds: [] })));
    setActiveChatId(null);
    setChatHistoryStack([null]);
    setChatHistoryIndex(0);
    void clearAllChatsApi().catch(() => {});
  }, [clearGenerationTimers]);

  const handleCreateProject = useCallback(
    (data: { name: string; description: string; instructions: string }) => {
      const prefix = currentUser?.email ? `${currentUser.email.toLowerCase()}:` : '';
      const id = `${prefix}proj-${Date.now()}`;
      const newProject: ProjectItem = {
        id,
        name: data.name,
        description: data.description,
        instructions: data.instructions,
        updatedAt: new Date().toISOString(),
        chatIds: [],
      };
      setProjects((prev) => [newProject, ...prev]);
      void createProjectApi(newProject).catch(() => {});
      return id;
    },
    [currentUser?.email],
  );

  const handleUpdateProject = useCallback(
    (projectId: string, updates: Partial<ProjectItem>) => {
      setProjects((prev) =>
        prev.map((proj) => {
          if (proj.id !== projectId) return proj;
          const updated = { ...proj, ...updates, updatedAt: new Date().toISOString() };
          void updateProjectApi(updated).catch(() => {});
          return updated;
        }),
      );
    },
    [],
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => prev.filter((proj) => proj.id !== projectId));
      if (activeProjectDraftId === projectId) {
        setActiveProjectDraftId(null);
      }
      void deleteProjectApi(projectId).catch(() => {});
    },
    [activeProjectDraftId],
  );

  const handleAddChatToProject = useCallback((projectId: string, chatId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId || proj.chatIds.includes(chatId)) return proj;
        const updated = {
          ...proj,
          updatedAt: new Date().toISOString(),
          chatIds: [chatId, ...proj.chatIds],
        };
        void updateProjectApi(updated).catch(() => {});
        return updated;
      }),
    );
  }, []);

  const handleRemoveChatFromProject = useCallback((projectId: string, chatId: string) => {
    setProjects((prev) =>
      prev.map((proj) => {
        if (proj.id !== projectId) return proj;
        const updated = { ...proj, chatIds: proj.chatIds.filter((id) => id !== chatId) };
        void updateProjectApi(updated).catch(() => {});
        return updated;
      }),
    );
  }, []);

  const handleStartChatInProject = useCallback(
    (project: ProjectItem) => {
      clearGenerationTimers();
      setReplyStatus('idle');
      setStreamingText('');
      setErrorMessage(null);
      setPendingChatId(null);
      setActiveChatId(null);
      setActiveProjectDraftId(project.id);
      pushHistoryEntry(null);
    },
    [clearGenerationTimers, pushHistoryEntry],
  );

  const handleSaveLibraryItem = useCallback(
    (item: { title: string; category: LibraryCategory; language?: string; content: string }) => {
      const prefix = currentUser?.email ? `${currentUser.email.toLowerCase()}:` : '';
      const id = `${prefix}lib-${Date.now()}`;
      const newItem: LibraryItem = {
        id,
        title: item.title,
        category: item.category,
        language: item.language,
        content: item.content,
        updatedAt: new Date().toISOString(),
        isCustom: true,
      };
      setCustomLibraryItems((prev) => [newItem, ...prev]);
      void createLibraryItemApi(newItem).catch(() => {});
      return id;
    },
    [currentUser?.email],
  );

  const handleDeleteLibraryItem = useCallback((item: LibraryItem) => {
    if (item.isCustom) {
      setCustomLibraryItems((prev) => prev.filter((entry) => entry.id !== item.id));
      void deleteLibraryItemApi(item.id).catch(() => {});
    } else if (item.chatId) {
      setChats((prev) =>
        prev.map((chat) =>
          chat.id === item.chatId ? { ...chat, document: undefined } : chat,
        ),
      );
      void updateChatApi(item.chatId, { clearDocument: true }).catch(() => {});
    }
  }, []);

  const handleUseLibraryPrompt = useCallback((promptText: string) => {
    setActiveChatId(null);
    setInputValue(promptText);
  }, []);

  const handleMessageFeedback = (messageId: string, feedback: MessageFeedback) => {
    if (!activeChatId) return;
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === activeChatId
          ? {
              ...chat,
              messages: chat.messages.map((msg) =>
                msg.id === messageId ? { ...msg, feedback } : msg,
              ),
            }
          : chat,
      ),
    );
    void updateMessageFeedbackApi(messageId, feedback).catch(() => {});
  };

  const handleRegenerate = (assistantMessageId: string) => {
    if (!activeChat || isGenerating) return;

    const index = activeChat.messages.findIndex((msg) => msg.id === assistantMessageId);
    if (index === -1) return;

    const precedingMessages = activeChat.messages.slice(0, index);
    const previousUserMessage = [...precedingMessages]
      .reverse()
      .find((msg) => msg.role === 'user');
    if (!previousUserMessage) return;

    const chatId = activeChat.id;
    const historyForGemini = precedingMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              messages: chat.messages.filter((msg) => msg.id !== assistantMessageId),
            }
          : chat,
      ),
    );

    void startGeminiGeneration(chatId, previousUserMessage.content, historyForGemini, {
      projectId: activeChat.projectId,
      regenerateMessageId: assistantMessageId,
    });
  };

  const handleEditUserMessage = async (messageId: string, nextContent: string) => {
    if (!activeChat || isGenerating) return;
    const trimmed = nextContent.trim();
    if (!trimmed) return;

    const index = activeChat.messages.findIndex(
      (msg) => msg.id === messageId && msg.role === 'user',
    );
    if (index === -1) return;

    const chatId = activeChat.id;
    const now = new Date().toISOString();
    const updatedMessages = activeChat.messages.slice(0, index + 1).map((msg) =>
      msg.id === messageId ? { ...msg, content: trimmed } : msg,
    );
    const historyForGemini = updatedMessages.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setChats((prev) =>
      prev.map((chat) =>
        chat.id === chatId
          ? {
              ...chat,
              updatedAt: now,
              messages: updatedMessages,
            }
          : chat,
      ),
    );

    try {
      await editUserMessageApi(chatId, messageId, trimmed);
    } catch (err) {
      setReplyStatus('error');
      setPendingChatId(chatId);
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save your edited message.',
      );
      return;
    }

    void startGeminiGeneration(chatId, trimmed, historyForGemini, {
      projectId: activeChat.projectId,
    });
  };

  const handleVoiceTurnComplete = useCallback(
    async (userTranscript: string, assistantReply: string) => {
      const now = new Date().toISOString();
      const emailPrefix = currentUser?.email ? `${currentUser.email.toLowerCase()}:` : '';
      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}-voice-user`,
        role: 'user',
        content: userTranscript,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}-voice-assistant`,
        role: 'assistant',
        content: assistantReply,
        createdAt: now,
      };

      const quickTitle = userTranscript.slice(0, 48).trim() || 'Voice conversation';
      let targetId = activeChatId;

      if (!targetId) {
        targetId = `${emailPrefix}chat-${Date.now()}`;
        const newChat: ChatThread = {
          id: targetId,
          title: quickTitle,
          group: 'today',
          updatedAt: now,
          messages: [userMsg, assistantMsg],
        };
        setChats((prev) => [newChat, ...prev]);
        setActiveChatId(targetId);
        pushHistoryEntry(targetId);
      } else {
        setChats((prev) =>
          prev.map((chat) =>
            chat.id === targetId
              ? {
                  ...chat,
                  title: chat.messages.length === 0 ? quickTitle : chat.title,
                  group: 'today',
                  updatedAt: now,
                  messages: [...chat.messages, userMsg, assistantMsg],
                }
              : chat,
          ),
        );
      }

      try {
        await createChatMessageApi({
          id: targetId,
          title: quickTitle,
          group: 'today',
          updatedAt: now,
          message: userMsg,
        });
        await saveAssistantPartialApi(targetId, assistantMsg);
        void generateGeminiTitleApi(targetId, userTranscript)
          .then((aiTitle) => {
            setChats((prev) =>
              prev.map((c) => (c.id === targetId ? { ...c, title: aiTitle } : c)),
            );
          })
          .catch(() => {});
      } catch {
        // Ignore persistence errors during background voice sync
      }
    },
    [activeChatId, currentUser?.email, pushHistoryEntry],
  );

  const handleRetryError = () => {
    if (!lastPromptForRetry) {
      setReplyStatus('idle');
      setErrorMessage(null);
      return;
    }
    void startGeminiGeneration(
      lastPromptForRetry.chatId,
      lastPromptForRetry.prompt,
      lastPromptForRetry.history,
      { projectId: lastPromptForRetry.projectId },
    );
  };

  const handleRetryConnection = () => {
    const online = checkConnection();
    if (online && replyStatus === 'error' && lastPromptForRetry) {
      void startGeminiGeneration(
        lastPromptForRetry.chatId,
        lastPromptForRetry.prompt,
        lastPromptForRetry.history,
        { projectId: lastPromptForRetry.projectId },
      );
    }
  };

  const applyAuthenticatedWorkspace = useCallback(
    (
      res: WorkspacePayload & { token?: string },
      options?: { isNewSignup?: boolean; keepSplash?: boolean },
    ) => {
      if (res.token) {
        setAuthToken(res.token);
      }
      hasAuthenticatedUserRef.current = true;
      setCurrentUser(res.user);
      setAppSettings(res.settings);
      setChats(res.chats);
      setProjects(res.projects);
      setCustomLibraryItems(res.customLibraryItems);
      setActiveChatId(null);
      setChatHistoryStack([null]);
      setChatHistoryIndex(0);
      setActiveProjectDraftId(null);
      if (!options?.keepSplash) {
        setAuthView('app');
      }

      const seenKey = `nova_welcome_seen_${res.user.email.toLowerCase()}`;
      let hasSeenWelcome = false;
      try {
        hasSeenWelcome = Boolean(window.localStorage.getItem(seenKey));
      } catch {
        hasSeenWelcome = false;
      }
      if (options?.isNewSignup || !hasSeenWelcome) {
        setIsWelcomeOpen(true);
      }
    },
    [],
  );

  const splashDoneRef = useRef(false);
  const sessionRestoreDoneRef = useRef(!getAuthToken());
  const hasAuthenticatedUserRef = useRef(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      sessionRestoreDoneRef.current = true;
      return;
    }

    let cancelled = false;
    fetchWorkspaceApi()
      .then((workspace) => {
        if (cancelled) return;
        sessionRestoreDoneRef.current = true;
        applyAuthenticatedWorkspace(workspace, { keepSplash: !splashDoneRef.current });
      })
      .catch(() => {
        if (cancelled) return;
        sessionRestoreDoneRef.current = true;
        setAuthToken(null);
        if (splashDoneRef.current) {
          setAuthView('login');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyAuthenticatedWorkspace]);

  const handleDismissWelcome = useCallback(() => {
    if (currentUser?.email) {
      try {
        window.localStorage.setItem(`nova_welcome_seen_${currentUser.email.toLowerCase()}`, '1');
      } catch {
        // Ignore storage errors
      }
    }
    setIsWelcomeOpen(false);
  }, [currentUser]);

  const handleSplashComplete = useCallback(() => {
    splashDoneRef.current = true;
    if (!sessionRestoreDoneRef.current) {
      return;
    }
    setAuthView(hasAuthenticatedUserRef.current ? 'app' : 'login');
  }, []);

  const handleLogin = useCallback(
    async (email: string, password: string) => {
      const res = await loginAccount(email, password);
      applyAuthenticatedWorkspace(res);
    },
    [applyAuthenticatedWorkspace],
  );

  const handleSignUp = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await signUpAccount(name, email, password);
      applyAuthenticatedWorkspace(res, { isNewSignup: true });
    },
    [applyAuthenticatedWorkspace],
  );

  const handleSignOut = useCallback(() => {
    clearGenerationTimers();
    setAuthToken(null);
    setReplyStatus('idle');
    setStreamingText('');
    setErrorMessage(null);
    setPendingChatId(null);
    setIsMobileSidebarOpen(false);
    setCurrentUser(null);
    hasAuthenticatedUserRef.current = false;
    setAuthView('login');
  }, [clearGenerationTimers]);

  if (authView === 'splash') {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  if (authView === 'login' || authView === 'signup') {
    return (
      <AuthPage
        mode={authView}
        onChangeMode={(nextMode) => setAuthView(nextMode)}
        onLogin={handleLogin}
        onSignUp={handleSignUp}
      />
    );
  }

  const activeUser: UserProfile = currentUser ?? {
    name: 'User',
    email: '',
    initials: 'U',
    greetByName: true,
  };
  const isThreadEmpty = !activeChat || activeChat.messages.length === 0;

  return (
    <div className="h-dvh w-full overflow-hidden flex bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text">
      <Sidebar
        chats={chats}
        activeChatId={activeChatId}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onTogglePinChat={handleTogglePinChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        user={activeUser}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onSignOut={handleSignOut}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isDesktopCollapsed={isDesktopSidebarCollapsed}
        onToggleDesktopCollapse={() => setIsDesktopSidebarCollapsed((prev) => !prev)}
        onOpenProjects={() => setIsProjectsOpen(true)}
        onOpenLibrary={() => setIsLibraryOpen(true)}
        canGoBack={chatHistoryIndex > 0}
        canGoForward={chatHistoryIndex < chatHistoryStack.length - 1}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
      />

      {/* Main Chat Column */}
      <div className="relative flex-1 flex flex-col min-w-0 h-dvh overflow-hidden">
        {/* Subtle Moving Ambient Background behind Chat Space & Chat Bar */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 right-[8%] w-[340px] h-[340px] rounded-full bg-gradient-to-br from-sky-400/18 via-indigo-400/10 to-transparent dark:from-sky-500/15 dark:via-indigo-500/10 blur-3xl animate-float-a" />
          <div className="absolute bottom-[6%] left-[6%] w-[360px] h-[360px] rounded-full bg-gradient-to-tr from-emerald-400/18 via-teal-400/10 to-transparent dark:from-emerald-500/14 dark:via-teal-500/10 blur-3xl animate-float-b" />
          <div
            className="absolute bottom-[2%] right-[14%] w-[260px] h-[260px] rounded-full bg-gradient-to-tl from-violet-400/16 via-rose-400/10 to-transparent dark:from-violet-500/14 dark:via-rose-500/10 blur-3xl animate-float-c"
            style={{ animationDelay: '-4s' }}
          />
          {/* Subtle floating geometric shapes */}
          <div className="absolute top-[18%] left-[7%] w-10 h-10 rounded-xl border border-sky-400/25 dark:border-sky-400/20 bg-sky-400/5 animate-float-a" />
          <div
            className="absolute bottom-[14%] right-[8%] w-14 h-14 rounded-full border border-emerald-400/25 dark:border-emerald-400/20 bg-emerald-400/5 animate-float-b"
            style={{ animationDelay: '-3s' }}
          />
          <div
            className="absolute bottom-[7%] left-[22%] w-16 h-6 rounded-full border border-violet-400/25 dark:border-violet-400/20 bg-violet-400/5 animate-float-c"
            style={{ animationDelay: '-7s' }}
          />
        </div>

        <TopBar
          activeChat={activeChat}
          onTogglePinChat={handleTogglePinChat}
          onRenameChat={handleRenameChat}
          isMobileSidebarOpen={isMobileSidebarOpen}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          isDesktopSidebarCollapsed={isDesktopSidebarCollapsed}
          onExpandDesktopSidebar={() => setIsDesktopSidebarCollapsed(false)}
          onNewChat={handleNewChat}
        />

        {!isOnline && <OfflineBanner onRetry={handleRetryConnection} />}

        {/* Scrollable Centered Chat Area */}
        <main className="relative z-10 flex-1 overflow-y-auto min-h-0">
          <div className="w-full max-w-[760px] min-h-full mx-auto px-sm sm:px-md md:px-lg pt-md md:pt-xl pb-md flex flex-col min-w-0">
            {isThreadEmpty && activeDraftProject && (
              <div className="mb-md px-sm py-xs rounded-lg bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border flex items-center justify-between gap-sm">
                <div className="flex items-center gap-xs min-w-0">
                  <IconBox
                    size={15}
                    stroke={1.75}
                    className="text-light-green dark:text-dark-green shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[12px] font-medium text-light-text dark:text-dark-text truncate">
                    Project: {activeDraftProject.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveProjectDraftId(null)}
                  aria-label="Clear project context"
                  className="text-light-muted dark:text-dark-muted hover:text-light-text dark:hover:text-dark-text shrink-0"
                >
                  <IconX size={14} stroke={1.75} aria-hidden="true" />
                </button>
              </div>
            )}

            {isThreadEmpty ? (
              <EmptyState
                userName={activeUser.nickname || activeUser.name}
                greetByName={activeUser.greetByName ?? true}
                suggestions={MOCK_SUGGESTIONS}
                onSelectSuggestion={(prompt) => {
                  void sendPrompt(prompt);
                }}
              />
            ) : (
              <section aria-label="Conversation messages" className="flex flex-col gap-xl mb-lg min-w-0">
                {activeChat.messages.map((message, index) =>
                  message.role === 'user' ? (
                    <UserMessage
                      key={message.id}
                      message={message}
                      onEditMessage={handleEditUserMessage}
                      disabled={isGenerating}
                    />
                  ) : (
                    <AssistantMessage
                      key={message.id}
                      message={message}
                      resolvedTheme={resolvedTheme}
                      onRegenerate={handleRegenerate}
                      onFeedback={handleMessageFeedback}
                      canRegenerate={index === activeChat.messages.length - 1 && !isGenerating}
                    />
                  ),
                )}

                {showActiveGeneration && replyStatus === 'thinking' && <ThinkingState />}

                {showActiveGeneration && replyStatus === 'streaming' && (
                  <StreamingState content={streamingText} resolvedTheme={resolvedTheme} />
                )}

                {showActiveGeneration && replyStatus === 'error' && (
                  <ErrorState
                    message={errorMessage ?? undefined}
                    onRetry={handleRetryError}
                  />
                )}

                <div ref={threadEndRef} />
              </section>
            )}
          </div>
        </main>

        {/* Pinned Bottom Input Pill with Safe-Area Handling */}
        <div className="relative z-10 shrink-0 w-full max-w-[760px] mx-auto px-sm sm:px-md md:px-lg pt-xs sm:pt-sm pb-[max(0.75rem,env(safe-area-inset-bottom))] md:pb-xl bg-transparent">
          <InputPill
            value={inputValue}
            onChange={setInputValue}
            onSend={handleSendFromComposer}
            onStop={handleStopGeneration}
            onOpenVoiceMode={() => setIsVoiceModeOpen(true)}
            dictationLanguage={dictationLanguage}
            onChangeDictationLanguage={setDictationLanguage}
            enterToSend={appSettings.enterToSend}
            enableVoiceMode={appSettings.enableVoiceMode}
            isGenerating={isGenerating && showActiveGeneration}
            isOffline={!isOnline}
          />
        </div>
      </div>

      {/* Subtle Completion Notification Toast */}
      {alertBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-50 max-w-[calc(100vw-2rem)] animate-fade-up inline-flex items-center gap-xs px-3 py-2 rounded-lg bg-light-bg dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-md text-[12px] font-medium text-light-text dark:text-dark-text"
        >
          <IconBell
            size={14}
            stroke={1.75}
            className="text-light-green dark:text-dark-green shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">{alertBanner}</span>
        </div>
      )}

      <VoiceModeModal
        isOpen={isVoiceModeOpen && appSettings.enableVoiceMode}
        language={dictationLanguage}
        onClose={() => setIsVoiceModeOpen(false)}
        onVoiceTurnComplete={handleVoiceTurnComplete}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        user={activeUser}
        appSettings={appSettings}
        dictationLanguage={dictationLanguage}
        chatCount={chats.length}
        resolvedTheme={resolvedTheme}
        onClose={() => setIsSettingsOpen(false)}
        onSaveProfile={handleUpdateProfile}
        onUpdateAppSettings={handleUpdateAppSettings}
        onChangeDictationLanguage={setDictationLanguage}
        onToggleTheme={toggleTheme}
        onTestAlert={() => triggerCompletionAlert('Response alert test')}
        onExportChats={handleExportChats}
        onClearAllChats={handleClearAllChats}
        onSignOut={handleSignOut}
      />

      <ProjectsModal
        isOpen={isProjectsOpen}
        projects={projects}
        chats={chats}
        onClose={() => setIsProjectsOpen(false)}
        onCreateProject={handleCreateProject}
        onUpdateProject={handleUpdateProject}
        onDeleteProject={handleDeleteProject}
        onAddChatToProject={handleAddChatToProject}
        onRemoveChatFromProject={handleRemoveChatFromProject}
        onOpenChat={handleSelectChat}
        onStartChatInProject={handleStartChatInProject}
      />

      <LibraryModal
        isOpen={isLibraryOpen}
        chats={chats}
        customItems={customLibraryItems}
        onClose={() => setIsLibraryOpen(false)}
        onSaveItem={handleSaveLibraryItem}
        onDeleteItem={handleDeleteLibraryItem}
        onOpenChat={handleSelectChat}
        onUsePrompt={handleUseLibraryPrompt}
      />

      <WelcomeModal
        isOpen={isWelcomeOpen}
        userName={activeUser.name}
        onContinue={handleDismissWelcome}
      />
    </div>
  );
}

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface UserProfile {
  name: string;
  nickname?: string;
  email: string;
  initials: string;
  avatarUrl?: string;
  greetByName?: boolean;
  hasUnreadUpdate?: boolean;
}

export interface AppSettings {
  enableVoiceMode: boolean;
  enterToSend: boolean;
  responseAlerts: boolean;
  saveChatsLocally: boolean;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  instructions: string;
  updatedAt: string;
  chatIds: string[];
}

export type LibraryCategory = 'code' | 'document' | 'prompt';

export interface LibraryItem {
  id: string;
  title: string;
  category: LibraryCategory;
  language?: string;
  content: string;
  updatedAt: string;
  chatId?: string;
  chatTitle?: string;
  isCustom?: boolean;
}

export interface UserFeatureFlags {
  voice: boolean;
  imageGeneration: boolean;
  webSearch: boolean;
  memory: boolean;
}

export interface SidePanelDocument {
  id: string;
  title: string;
  language: string;
  content: string;
}

export type MessageFeedback = 'like' | 'dislike' | null;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  feedback?: MessageFeedback;
  attachmentLabel?: string;
}

export type ChatGroupKey = 'today' | 'previous7Days' | 'older';

export interface ChatThread {
  id: string;
  title: string;
  group: ChatGroupKey;
  updatedAt: string;
  isPinned?: boolean;
  projectId?: string;
  messages: ChatMessage[];
  document?: SidePanelDocument;
}

export type SuggestionIconKey = 'code' | 'notes' | 'bulb' | 'sparkles';

export interface SuggestionItem {
  id: string;
  icon: SuggestionIconKey;
  title: string;
  description: string;
}

export type ReplyStatus = 'idle' | 'thinking' | 'streaming' | 'error';

export type AttachmentType = 'image' | 'file' | 'camera';

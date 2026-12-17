import type {
  AppSettings,
  ChatGroupKey,
  SuggestionItem,
} from '../types/chat';

export const APP_MODEL_NAME = 'Nova';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  enableVoiceMode: true,
  enterToSend: true,
  responseAlerts: true,
  saveChatsLocally: true,
};

export const CHAT_GROUP_LABELS: Record<ChatGroupKey, string> = {
  today: 'Today',
  previous7Days: 'Previous 7 days',
  older: 'Older',
};

export const CHAT_GROUP_ORDER: ChatGroupKey[] = ['today', 'previous7Days', 'older'];

export const MOCK_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'sug-code',
    icon: 'code',
    title: 'Write code',
    description: 'Build a typed streaming parser in TypeScript',
  },
  {
    id: 'sug-summarize',
    icon: 'notes',
    title: 'Summarize',
    description: 'Distill a 20-page architecture RFC into key risks',
  },
  {
    id: 'sug-explain',
    icon: 'bulb',
    title: 'Explain',
    description: 'Break down CRDT conflict resolution simply',
  },
  {
    id: 'sug-brainstorm',
    icon: 'sparkles',
    title: 'Brainstorm',
    description: 'Explore onboarding flows for a minimal notes app',
  },
];

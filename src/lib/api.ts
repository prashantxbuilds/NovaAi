import type {
  AppSettings,
  ChatGroupKey,
  ChatMessage,
  ChatThread,
  LibraryCategory,
  LibraryItem,
  MessageFeedback,
  ProjectItem,
  SidePanelDocument,
  UserProfile,
} from '../types/chat';

export interface WorkspacePayload {
  user: UserProfile;
  settings: AppSettings;
  chats: ChatThread[];
  projects: ProjectItem[];
  customLibraryItems: LibraryItem[];
  storageMode: 'supabase' | 'memory';
}

export interface AuthResponse extends WorkspacePayload {
  token: string;
}

const AUTH_TOKEN_STORAGE_KEY = 'nova_auth_token';

function readStoredAuthToken(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

let activeAuthToken: string | null = readStoredAuthToken();

export function setAuthToken(token: string | null) {
  activeAuthToken = token;
  try {
    if (typeof window !== 'undefined') {
      if (token) {
        window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export function getAuthToken(): string | null {
  return activeAuthToken;
}

async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (activeAuthToken) {
    headers.set('Authorization', `Bearer ${activeAuthToken}`);
  }

  const response = await fetch(path, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export async function loginAccount(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function signUpAccount(
  name: string,
  email: string,
  password: string,
): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function fetchWorkspaceApi(): Promise<WorkspacePayload> {
  return apiRequest<WorkspacePayload>('/api/workspace');
}

export async function updateProfileApi(
  updates: Partial<Pick<UserProfile, 'name' | 'nickname' | 'avatarUrl' | 'greetByName'>>,
): Promise<{ user: UserProfile }> {
  return apiRequest<{ user: UserProfile }>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function updateSettingsApi(
  updates: Partial<AppSettings>,
): Promise<{ settings: AppSettings }> {
  return apiRequest<{ settings: AppSettings }>('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function createChatMessageApi(payload: {
  id: string;
  title: string;
  group: ChatGroupKey;
  projectId?: string;
  updatedAt: string;
  message: ChatMessage;
}): Promise<void> {
  await apiRequest('/api/chats', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function saveAssistantPartialApi(
  chatId: string,
  message: ChatMessage,
): Promise<void> {
  await apiRequest(`/api/chats/${encodeURIComponent(chatId)}/messages`, {
    method: 'POST',
    body: JSON.stringify(message),
  });
}

export async function editUserMessageApi(
  chatId: string,
  messageId: string,
  content: string,
): Promise<void> {
  await apiRequest(
    `/api/chats/${encodeURIComponent(chatId)}/messages/${encodeURIComponent(messageId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    },
  );
}

export async function updateChatApi(
  chatId: string,
  updates: { title?: string; isPinned?: boolean; clearDocument?: boolean },
): Promise<void> {
  await apiRequest(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function deleteChatApi(chatId: string): Promise<void> {
  await apiRequest(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: 'DELETE',
  });
}

export async function clearAllChatsApi(): Promise<void> {
  await apiRequest('/api/chats', {
    method: 'DELETE',
  });
}

export async function updateMessageFeedbackApi(
  messageId: string,
  feedback: MessageFeedback,
): Promise<void> {
  await apiRequest(`/api/messages/${encodeURIComponent(messageId)}/feedback`, {
    method: 'PATCH',
    body: JSON.stringify({ feedback }),
  });
}

export async function createProjectApi(project: ProjectItem): Promise<void> {
  await apiRequest('/api/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  });
}

export async function updateProjectApi(project: ProjectItem): Promise<void> {
  await apiRequest(`/api/projects/${encodeURIComponent(project.id)}`, {
    method: 'PATCH',
    body: JSON.stringify(project),
  });
}

export async function deleteProjectApi(projectId: string): Promise<void> {
  await apiRequest(`/api/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
  });
}

export async function createLibraryItemApi(item: LibraryItem): Promise<void> {
  await apiRequest('/api/library', {
    method: 'POST',
    body: JSON.stringify(item),
  });
}

export async function deleteLibraryItemApi(itemId: string): Promise<void> {
  await apiRequest(`/api/library/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

export async function generateGeminiTitleApi(chatId: string, prompt: string): Promise<string> {
  const res = await apiRequest<{ title: string }>('/api/gemini/title', {
    method: 'POST',
    body: JSON.stringify({ chatId, prompt }),
  });
  return res.title;
}

export async function generateVoiceReplyApi(prompt: string): Promise<string> {
  const res = await apiRequest<{ content: string }>('/api/gemini/voice', {
    method: 'POST',
    body: JSON.stringify({ prompt }),
  });
  return res.content;
}

export interface StreamGeminiReplyOptions {
  chatId: string;
  prompt: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  projectId?: string;
  regenerateMessageId?: string;
  signal?: AbortSignal;
  onDelta: (accumulatedText: string) => void;
  onDone: (result: { message: ChatMessage; document?: SidePanelDocument }) => void;
}

export async function streamGeminiReplyApi({
  chatId,
  prompt,
  history,
  projectId,
  regenerateMessageId,
  signal,
  onDelta,
  onDone,
}: StreamGeminiReplyOptions): Promise<void> {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (activeAuthToken) {
    headers.set('Authorization', `Bearer ${activeAuthToken}`);
  }

  const response = await fetch('/api/gemini/chat', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      chatId,
      prompt,
      history,
      projectId,
      regenerateMessageId,
    }),
    signal,
  });

  if (!response.ok) {
    const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || `Gemini request failed (${response.status})`);
  }

  if (!response.body) {
    throw new Error('Streaming response body unavailable.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = '';
  let fullText = '';
  let receivedDone = false;

  const processFrames = (frames: string[]) => {
    for (const frame of frames) {
      const line = frame
        .split(/\r?\n/)
        .find((entry) => entry.startsWith('data:'));
      if (!line) continue;

      const jsonText = line.slice(5).trim();
      if (!jsonText) continue;

      const parsed = JSON.parse(jsonText) as
        | { type: 'delta'; text: string }
        | { type: 'done'; message: ChatMessage; document?: SidePanelDocument }
        | { type: 'error'; error: string };

      if (parsed.type === 'delta' && parsed.text) {
        fullText += parsed.text;
        onDelta(fullText);
      } else if (parsed.type === 'done') {
        receivedDone = true;
        onDone({ message: parsed.message, document: parsed.document });
      } else if (parsed.type === 'error') {
        throw new Error(parsed.error || 'Gemini streaming failed.');
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      sseBuffer += decoder.decode();
      if (sseBuffer.trim()) {
        processFrames(sseBuffer.split(/\r?\n\r?\n/));
      }
      break;
    }

    sseBuffer += decoder.decode(value, { stream: true });
    const frames = sseBuffer.split(/\r?\n\r?\n/);
    sseBuffer = frames.pop() ?? '';
    processFrames(frames);
  }

  if (!receivedDone) {
    if (fullText.trim()) {
      onDone({
        message: {
          id: `msg-${Date.now()}-assistant`,
          role: 'assistant',
          content: fullText.trim(),
          createdAt: new Date().toISOString(),
        },
      });
    } else {
      throw new Error('No response received from the AI stream. Please try again.');
    }
  }
}

export type { LibraryCategory };

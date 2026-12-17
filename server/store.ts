import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_APP_SETTINGS } from '../src/data/mockData.ts';
import type {
  AppSettings,
  ChatMessage,
  ChatThread,
  LibraryCategory,
  LibraryItem,
  MessageFeedback,
  ProjectItem,
  SidePanelDocument,
  UserProfile,
} from '../src/types/chat.ts';
import { hashPassword } from './auth.ts';

export interface StoredUserRecord {
  email: string;
  passwordHash: string | null;
  name: string;
  nickname?: string;
  avatarUrl?: string;
  greetByName: boolean;
  settings: AppSettings;
}

export interface WorkspaceSnapshot {
  user: UserProfile;
  settings: AppSettings;
  chats: ChatThread[];
  projects: ProjectItem[];
  customLibraryItems: LibraryItem[];
  storageMode: 'supabase' | 'memory';
}

interface MemoryUserBucket {
  user: StoredUserRecord;
  chats: ChatThread[];
  projects: ProjectItem[];
  customLibraryItems: LibraryItem[];
}

const memoryStore = new Map<string, MemoryUserBucket>();

let cachedSupabaseUrl: string | undefined;
let cachedSupabaseKey: string | undefined;
let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  if (!cachedClient || cachedSupabaseUrl !== url || cachedSupabaseKey !== key) {
    cachedSupabaseUrl = url;
    cachedSupabaseKey = key;
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return cachedClient;
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toUserProfile(record: StoredUserRecord): UserProfile {
  return {
    name: record.name,
    nickname: record.nickname,
    email: record.email,
    initials: computeInitials(record.name),
    avatarUrl: record.avatarUrl,
    greetByName: record.greetByName,
    hasUnreadUpdate: true,
  };
}

function getOrCreateMemoryBucket(email: string, defaultName = 'Nova User'): MemoryUserBucket {
  const key = email.toLowerCase();
  const existing = memoryStore.get(key);
  if (existing) return existing;

  const bucket: MemoryUserBucket = {
    user: {
      email: key,
      passwordHash: null,
      name: defaultName,
      greetByName: true,
      settings: { ...DEFAULT_APP_SETTINGS },
    },
    chats: [],
    projects: [],
    customLibraryItems: [],
  };
  memoryStore.set(key, bucket);
  return bucket;
}

export async function findUserRecord(email: string): Promise<StoredUserRecord | null> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();
  if (!supabase) {
    return memoryStore.get(key)?.user ?? null;
  }

  const { data, error } = await supabase
    .from('nova_users')
    .select('email, password_hash, name, nickname, avatar_url, greet_by_name, settings')
    .eq('email', key)
    .maybeSingle();

  if (error) {
    console.error('[store] findUserRecord error:', error.message);
    throw new Error('Could not read account information');
  }
  if (!data) return null;

  return {
    email: data.email as string,
    passwordHash: (data.password_hash as string | null) ?? null,
    name: data.name as string,
    nickname: (data.nickname as string | null) ?? undefined,
    avatarUrl: (data.avatar_url as string | null) ?? undefined,
    greetByName: typeof data.greet_by_name === 'boolean' ? data.greet_by_name : true,
    settings: {
      ...DEFAULT_APP_SETTINGS,
      ...((data.settings as Partial<AppSettings> | null) ?? {}),
    },
  };
}

export async function createUserAccount(params: {
  email: string;
  name: string;
  password?: string;
}): Promise<StoredUserRecord> {
  const key = params.email.toLowerCase();
  const passwordHash = params.password ? hashPassword(params.password) : null;
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key, params.name);
    bucket.user.name = params.name;
    bucket.user.passwordHash = passwordHash;
    return bucket.user;
  }

  const { error } = await supabase.from('nova_users').insert({
    email: key,
    password_hash: passwordHash,
    name: params.name,
    greet_by_name: true,
    settings: DEFAULT_APP_SETTINGS,
  });

  if (error) {
    console.error('[store] createUserAccount error:', error.message);
    throw new Error('Could not create user account');
  }

  // Also register the user in Supabase Auth (Authentication -> Users)
  if (params.password) {
    const { error: authError } = await supabase.auth.admin.createUser({
      email: key,
      password: params.password,
      email_confirm: true,
      user_metadata: { name: params.name },
    });
    if (authError && !authError.message.toLowerCase().includes('already')) {
      console.error('[store] supabase.auth.admin.createUser error:', authError.message);
    }
  }

  return {
    email: key,
    passwordHash,
    name: params.name,
    greetByName: true,
    settings: { ...DEFAULT_APP_SETTINGS },
  };
}

export async function getWorkspaceSnapshot(email: string): Promise<WorkspaceSnapshot> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    return {
      user: toUserProfile(bucket.user),
      settings: { ...bucket.user.settings },
      chats: bucket.chats,
      projects: bucket.projects,
      customLibraryItems: bucket.customLibraryItems,
      storageMode: 'memory',
    };
  }

  const userRecord = await findUserRecord(key);
  if (!userRecord) {
    throw new Error('Account not found');
  }

  const [chatsRes, msgsRes, projsRes, libRes] = await Promise.all([
    supabase
      .from('nova_chats')
      .select('id, title, chat_group, is_pinned, project_id, document, updated_at')
      .eq('user_email', key)
      .order('updated_at', { ascending: false }),
    supabase
      .from('nova_messages')
      .select('id, chat_id, role, content, feedback, attachment_label, created_at')
      .eq('user_email', key)
      .order('created_at', { ascending: true }),
    supabase
      .from('nova_projects')
      .select('id, name, description, instructions, chat_ids, updated_at')
      .eq('user_email', key)
      .order('updated_at', { ascending: false }),
    supabase
      .from('nova_library_items')
      .select('id, title, category, language, content, chat_id, chat_title, is_custom, updated_at')
      .eq('user_email', key)
      .order('updated_at', { ascending: false }),
  ]);

  if (chatsRes.error || msgsRes.error || projsRes.error || libRes.error) {
    console.error('[store] getWorkspaceSnapshot error:', {
      chats: chatsRes.error?.message,
      msgs: msgsRes.error?.message,
      projs: projsRes.error?.message,
      lib: libRes.error?.message,
    });
    throw new Error('Could not load workspace data');
  }

  const messagesByChat = new Map<string, ChatMessage[]>();
  for (const row of msgsRes.data ?? []) {
    const cid = row.chat_id as string;
    const list = messagesByChat.get(cid) ?? [];
    list.push({
      id: row.id as string,
      role: row.role as 'user' | 'assistant',
      content: row.content as string,
      feedback: (row.feedback as MessageFeedback | null) ?? undefined,
      attachmentLabel: (row.attachment_label as string | null) ?? undefined,
      createdAt: row.created_at as string,
    });
    messagesByChat.set(cid, list);
  }

  const chats: ChatThread[] = (chatsRes.data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    group: (row.chat_group as ChatThread['group']) || 'today',
    isPinned: Boolean(row.is_pinned),
    projectId: (row.project_id as string | null) ?? undefined,
    document: (row.document as SidePanelDocument | null) ?? undefined,
    updatedAt: row.updated_at as string,
    messages: messagesByChat.get(row.id as string) ?? [],
  }));

  const projects: ProjectItem[] = (projsRes.data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    description: (row.description as string) ?? '',
    instructions: (row.instructions as string) ?? '',
    chatIds: Array.isArray(row.chat_ids) ? (row.chat_ids as string[]) : [],
    updatedAt: row.updated_at as string,
  }));

  const customLibraryItems: LibraryItem[] = (libRes.data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    category: row.category as LibraryCategory,
    language: (row.language as string | null) ?? undefined,
    content: row.content as string,
    chatId: (row.chat_id as string | null) ?? undefined,
    chatTitle: (row.chat_title as string | null) ?? undefined,
    isCustom: Boolean(row.is_custom),
    updatedAt: row.updated_at as string,
  }));

  return {
    user: toUserProfile(userRecord),
    settings: userRecord.settings,
    chats,
    projects,
    customLibraryItems,
    storageMode: 'supabase',
  };
}

export async function updateUserProfileRecord(
  email: string,
  updates: Partial<Pick<UserProfile, 'name' | 'nickname' | 'avatarUrl' | 'greetByName'>>,
): Promise<UserProfile> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    if (updates.name !== undefined) bucket.user.name = updates.name;
    if ('nickname' in updates) bucket.user.nickname = updates.nickname;
    if ('avatarUrl' in updates) bucket.user.avatarUrl = updates.avatarUrl;
    if (updates.greetByName !== undefined) bucket.user.greetByName = updates.greetByName;
    return toUserProfile(bucket.user);
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined) patch.name = updates.name;
  if ('nickname' in updates) patch.nickname = updates.nickname ?? null;
  if ('avatarUrl' in updates) patch.avatar_url = updates.avatarUrl ?? null;
  if (updates.greetByName !== undefined) patch.greet_by_name = updates.greetByName;

  const { error } = await supabase.from('nova_users').update(patch).eq('email', key);
  if (error) {
    console.error('[store] updateUserProfileRecord error:', error.message);
    throw new Error('Could not update profile');
  }
  const updated = await findUserRecord(key);
  if (!updated) throw new Error('Account not found');
  return toUserProfile(updated);
}

export async function updateUserSettingsRecord(
  email: string,
  updates: Partial<AppSettings>,
): Promise<AppSettings> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    bucket.user.settings = { ...bucket.user.settings, ...updates };
    return bucket.user.settings;
  }

  const current = await findUserRecord(key);
  if (!current) throw new Error('Account not found');
  const nextSettings = { ...current.settings, ...updates };

  const { error } = await supabase
    .from('nova_users')
    .update({ settings: nextSettings, updated_at: new Date().toISOString() })
    .eq('email', key);

  if (error) {
    console.error('[store] updateUserSettingsRecord error:', error.message);
    throw new Error('Could not save settings');
  }
  return nextSettings;
}

export async function upsertChatAndMessage(
  email: string,
  chat: {
    id: string;
    title: string;
    group: ChatThread['group'];
    projectId?: string;
    updatedAt: string;
  },
  message: ChatMessage,
): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const existing = bucket.chats.find((c) => c.id === chat.id);
    if (existing) {
      existing.title = chat.title;
      existing.group = chat.group;
      existing.updatedAt = chat.updatedAt;
      existing.messages.push(message);
    } else {
      bucket.chats.unshift({
        id: chat.id,
        title: chat.title,
        group: chat.group,
        projectId: chat.projectId,
        updatedAt: chat.updatedAt,
        messages: [message],
      });
    }
    return;
  }

  const { error: chatErr } = await supabase.from('nova_chats').upsert(
    {
      id: chat.id,
      user_email: key,
      title: chat.title,
      chat_group: chat.group,
      project_id: chat.projectId ?? null,
      updated_at: chat.updatedAt,
    },
    { onConflict: 'id' },
  );
  if (chatErr) {
    console.error('[store] upsertChat error:', chatErr.message);
    throw new Error('Could not save conversation');
  }

  const { error: msgErr } = await supabase.from('nova_messages').upsert(
    {
      id: message.id,
      chat_id: chat.id,
      user_email: key,
      role: message.role,
      content: message.content,
      attachment_label: message.attachmentLabel ?? null,
      created_at: message.createdAt,
    },
    { onConflict: 'id' },
  );
  if (msgErr) {
    console.error('[store] upsertMessage error:', msgErr.message);
    throw new Error('Could not save message');
  }
}

export async function saveAssistantReplyRecord(
  email: string,
  chatId: string,
  message: ChatMessage,
  document?: SidePanelDocument,
): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const existing = bucket.chats.find((c) => c.id === chatId);
    if (existing) {
      existing.updatedAt = message.createdAt;
      existing.messages.push(message);
      if (document) existing.document = document;
    }
    return;
  }

  const chatPatch: Record<string, unknown> = { updated_at: message.createdAt };
  if (document) chatPatch.document = document;

  const { error: chatErr } = await supabase
    .from('nova_chats')
    .update(chatPatch)
    .eq('id', chatId)
    .eq('user_email', key);

  if (chatErr) {
    console.error('[store] saveAssistantReply chatErr:', chatErr.message);
    throw new Error('Could not update conversation');
  }

  const { error: msgErr } = await supabase.from('nova_messages').insert({
    id: message.id,
    chat_id: chatId,
    user_email: key,
    role: message.role,
    content: message.content,
    created_at: message.createdAt,
  });

  if (msgErr) {
    console.error('[store] saveAssistantReply msgErr:', msgErr.message);
    throw new Error('Could not save reply');
  }
}

export async function updateChatRecord(
  email: string,
  chatId: string,
  updates: { title?: string; isPinned?: boolean; clearDocument?: boolean },
): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const target = bucket.chats.find((c) => c.id === chatId);
    if (target) {
      if (updates.title !== undefined) target.title = updates.title;
      if (updates.isPinned !== undefined) target.isPinned = updates.isPinned;
      if (updates.clearDocument) target.document = undefined;
    }
    return;
  }

  const patch: Record<string, unknown> = {};
  if (updates.title !== undefined) patch.title = updates.title;
  if (updates.isPinned !== undefined) patch.is_pinned = updates.isPinned;
  if (updates.clearDocument) patch.document = null;

  const { error } = await supabase
    .from('nova_chats')
    .update(patch)
    .eq('id', chatId)
    .eq('user_email', key);

  if (error) {
    console.error('[store] updateChatRecord error:', error.message);
    throw new Error('Could not update conversation');
  }
}

export async function deleteChatRecord(email: string, chatId: string): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    bucket.chats = bucket.chats.filter((c) => c.id !== chatId);
    bucket.projects = bucket.projects.map((p) => ({
      ...p,
      chatIds: p.chatIds.filter((id) => id !== chatId),
    }));
    return;
  }

  const { error } = await supabase
    .from('nova_chats')
    .delete()
    .eq('id', chatId)
    .eq('user_email', key);

  if (error) {
    console.error('[store] deleteChatRecord error:', error.message);
    throw new Error('Could not delete conversation');
  }
}

export async function clearAllChatsRecord(email: string): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    bucket.chats = [];
    bucket.projects = bucket.projects.map((p) => ({ ...p, chatIds: [] }));
    return;
  }

  const { error } = await supabase.from('nova_chats').delete().eq('user_email', key);
  if (error) {
    console.error('[store] clearAllChatsRecord error:', error.message);
    throw new Error('Could not clear conversations');
  }
  await supabase.from('nova_projects').update({ chat_ids: [] }).eq('user_email', key);
}

export async function editUserMessageRecord(
  email: string,
  chatId: string,
  messageId: string,
  nextContent: string,
): Promise<void> {
  const key = email.toLowerCase();
  const now = new Date().toISOString();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const chat = bucket.chats.find((c) => c.id === chatId);
    if (!chat) throw new Error('Conversation not found');
    const idx = chat.messages.findIndex((m) => m.id === messageId && m.role === 'user');
    if (idx === -1) throw new Error('Message not found');
    chat.messages[idx] = { ...chat.messages[idx], content: nextContent };
    chat.messages = chat.messages.slice(0, idx + 1);
    chat.updatedAt = now;
    return;
  }

  const { data: rows, error: readErr } = await supabase
    .from('nova_messages')
    .select('id, role')
    .eq('chat_id', chatId)
    .eq('user_email', key)
    .order('created_at', { ascending: true });

  if (readErr) {
    console.error('[store] editUserMessageRecord read error:', readErr.message);
    throw new Error('Could not read conversation messages');
  }

  const idx = (rows ?? []).findIndex((row) => row.id === messageId && row.role === 'user');
  if (idx === -1) {
    throw new Error('Message not found');
  }

  const { error: updateErr } = await supabase
    .from('nova_messages')
    .update({ content: nextContent })
    .eq('id', messageId)
    .eq('chat_id', chatId)
    .eq('user_email', key);

  if (updateErr) {
    console.error('[store] editUserMessageRecord update error:', updateErr.message);
    throw new Error('Could not update message');
  }

  const trailingIds = (rows ?? []).slice(idx + 1).map((row) => row.id as string);
  if (trailingIds.length > 0) {
    const { error: delErr } = await supabase
      .from('nova_messages')
      .delete()
      .in('id', trailingIds)
      .eq('chat_id', chatId)
      .eq('user_email', key);

    if (delErr) {
      console.error('[store] editUserMessageRecord truncate error:', delErr.message);
      throw new Error('Could not clear subsequent messages');
    }
  }

  await supabase
    .from('nova_chats')
    .update({ updated_at: now })
    .eq('id', chatId)
    .eq('user_email', key);
}

export async function deleteMessageRecord(
  email: string,
  chatId: string,
  messageId: string,
): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const chat = bucket.chats.find((c) => c.id === chatId);
    if (chat) {
      chat.messages = chat.messages.filter((m) => m.id !== messageId);
    }
    return;
  }

  const { error } = await supabase
    .from('nova_messages')
    .delete()
    .eq('id', messageId)
    .eq('chat_id', chatId)
    .eq('user_email', key);

  if (error) {
    console.error('[store] deleteMessageRecord error:', error.message);
    throw new Error('Could not update message');
  }
}

export async function updateMessageFeedbackRecord(
  email: string,
  messageId: string,
  feedback: MessageFeedback,
): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    for (const chat of bucket.chats) {
      const msg = chat.messages.find((m) => m.id === messageId);
      if (msg) msg.feedback = feedback;
    }
    return;
  }

  const { error } = await supabase
    .from('nova_messages')
    .update({ feedback })
    .eq('id', messageId)
    .eq('user_email', key);

  if (error) {
    console.error('[store] updateMessageFeedbackRecord error:', error.message);
    throw new Error('Could not save feedback');
  }
}

export async function getProjectInstructionsForChat(
  email: string,
  chatId: string,
  explicitProjectId?: string,
): Promise<string | undefined> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const project = explicitProjectId
      ? bucket.projects.find((p) => p.id === explicitProjectId)
      : bucket.projects.find((p) => p.chatIds.includes(chatId));
    return project?.instructions || undefined;
  }

  if (explicitProjectId) {
    const { data } = await supabase
      .from('nova_projects')
      .select('instructions')
      .eq('id', explicitProjectId)
      .eq('user_email', key)
      .maybeSingle();
    return (data?.instructions as string | undefined) || undefined;
  }

  const { data } = await supabase
    .from('nova_projects')
    .select('instructions, chat_ids')
    .eq('user_email', key);

  for (const row of data ?? []) {
    const chatIds = Array.isArray(row.chat_ids) ? (row.chat_ids as string[]) : [];
    if (chatIds.includes(chatId)) {
      return (row.instructions as string | undefined) || undefined;
    }
  }
  return undefined;
}

export async function upsertProjectRecord(email: string, project: ProjectItem): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    const idx = bucket.projects.findIndex((p) => p.id === project.id);
    if (idx >= 0) bucket.projects[idx] = project;
    else bucket.projects.unshift(project);
    return;
  }

  const { error } = await supabase.from('nova_projects').upsert(
    {
      id: project.id,
      user_email: key,
      name: project.name,
      description: project.description,
      instructions: project.instructions,
      chat_ids: project.chatIds,
      updated_at: project.updatedAt,
    },
    { onConflict: 'id' },
  );

  if (error) {
    console.error('[store] upsertProjectRecord error:', error.message);
    throw new Error('Could not save project');
  }
}

export async function deleteProjectRecord(email: string, projectId: string): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    bucket.projects = bucket.projects.filter((p) => p.id !== projectId);
    return;
  }

  const { error } = await supabase
    .from('nova_projects')
    .delete()
    .eq('id', projectId)
    .eq('user_email', key);

  if (error) {
    console.error('[store] deleteProjectRecord error:', error.message);
    throw new Error('Could not delete project');
  }
}

export async function createLibraryItemRecord(email: string, item: LibraryItem): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    bucket.customLibraryItems.unshift(item);
    return;
  }

  const { error } = await supabase.from('nova_library_items').insert({
    id: item.id,
    user_email: key,
    title: item.title,
    category: item.category,
    language: item.language ?? null,
    content: item.content,
    chat_id: item.chatId ?? null,
    chat_title: item.chatTitle ?? null,
    is_custom: true,
    updated_at: item.updatedAt,
  });

  if (error) {
    console.error('[store] createLibraryItemRecord error:', error.message);
    throw new Error('Could not save library item');
  }
}

export async function deleteLibraryItemRecord(email: string, itemId: string): Promise<void> {
  const key = email.toLowerCase();
  const supabase = getSupabaseClient();

  if (!supabase) {
    const bucket = getOrCreateMemoryBucket(key);
    bucket.customLibraryItems = bucket.customLibraryItems.filter((item) => item.id !== itemId);
    return;
  }

  const { error } = await supabase
    .from('nova_library_items')
    .delete()
    .eq('id', itemId)
    .eq('user_email', key);

  if (error) {
    console.error('[store] deleteLibraryItemRecord error:', error.message);
    throw new Error('Could not delete library item');
  }
}

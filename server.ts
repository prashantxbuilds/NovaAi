import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import {
  requireAuth,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { generateGeminiTitle, streamGeminiChat, type HistoryTurnInput } from './server/gemini.ts';
import {
  clearAllChatsRecord,
  createLibraryItemRecord,
  createUserAccount,
  deleteChatRecord,
  deleteLibraryItemRecord,
  deleteMessageRecord,
  deleteProjectRecord,
  editUserMessageRecord,
  findUserRecord,
  getProjectInstructionsForChat,
  getWorkspaceSnapshot,
  isSupabaseConfigured,
  saveAssistantReplyRecord,
  updateChatRecord,
  updateMessageFeedbackRecord,
  updateUserProfileRecord,
  updateUserSettingsRecord,
  upsertChatAndMessage,
  upsertProjectRecord,
} from './server/store.ts';
import type {
  AppSettings,
  ChatGroupKey,
  ChatMessage,
  LibraryCategory,
  MessageFeedback,
  ProjectItem,
  SidePanelDocument,
} from './src/types/chat.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_GROUPS = new Set<ChatGroupKey>(['today', 'previous7Days', 'older']);
const VALID_CATEGORIES = new Set<LibraryCategory>(['code', 'document', 'prompt']);

function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getExtensionForLanguage(lang: string): string {
  const clean = lang.toLowerCase();
  if (clean === 'typescript' || clean === 'ts') return 'ts';
  if (clean === 'tsx') return 'tsx';
  if (clean === 'javascript' || clean === 'js') return 'js';
  if (clean === 'jsx') return 'jsx';
  if (clean === 'python' || clean === 'py') return 'py';
  if (clean === 'sql') return 'sql';
  if (clean === 'json') return 'json';
  if (clean === 'html') return 'html';
  if (clean === 'css') return 'css';
  if (clean === 'bash' || clean === 'sh' || clean === 'shell') return 'sh';
  if (clean === 'markdown' || clean === 'md') return 'md';
  return 'txt';
}

function extractSidePanelDocument(markdown: string): SidePanelDocument | undefined {
  const match = markdown.match(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/);
  if (!match) return undefined;
  const language = (match[1] || 'text').trim().toLowerCase();
  const content = (match[2] || '').trim();
  if (!content || content.split('\n').length < 3) return undefined;

  const ext = getExtensionForLanguage(language);
  return {
    id: `doc-${Date.now()}`,
    title: `snippet.${ext}`,
    language,
    content,
  };
}

function asTrimmedString(value: unknown, maxLen = 4000): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: isGeminiConfigured(),
      supabaseConfigured: isSupabaseConfigured(),
    });
  });

  // Auth routes
  app.post('/api/auth/signup', async (req: Request, res: Response) => {
    try {
      const name = asTrimmedString(req.body?.name, 120);
      const emailRaw = asTrimmedString(req.body?.email, 254);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!name || name.length < 2) {
        res.status(400).json({ error: 'Enter your full name (at least 2 characters).' });
        return;
      }
      if (!emailRaw || !EMAIL_REGEX.test(emailRaw)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      if (password.length < 8 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
        return;
      }

      const email = emailRaw.toLowerCase();
      const existing = await findUserRecord(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      await createUserAccount({ email, name, password });
      const snapshot = await getWorkspaceSnapshot(email);
      const token = signSessionToken(email);
      res.status(201).json({ token, ...snapshot });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to create account';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const emailRaw = asTrimmedString(req.body?.email, 254);
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!emailRaw || !EMAIL_REGEX.test(emailRaw)) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters.' });
        return;
      }

      const email = emailRaw.toLowerCase();
      const existing = await findUserRecord(email);
      if (!existing || !existing.passwordHash || !verifyPassword(password, existing.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const snapshot = await getWorkspaceSnapshot(email);
      const token = signSessionToken(email);
      res.json({ token, ...snapshot });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in';
      res.status(500).json({ error: msg });
    }
  });

  // Workspace snapshot
  app.get('/api/workspace', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const snapshot = await getWorkspaceSnapshot(req.userEmail!);
      res.json(snapshot);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to load workspace';
      res.status(500).json({ error: msg });
    }
  });

  // Profile & Settings
  app.patch('/api/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body ?? {};
      const updates: {
        name?: string;
        nickname?: string;
        avatarUrl?: string;
        greetByName?: boolean;
      } = {};

      if (typeof body.name === 'string') {
        const cleanName = body.name.trim().slice(0, 120);
        if (cleanName.length >= 1) updates.name = cleanName;
      }
      if ('nickname' in body) {
        updates.nickname =
          typeof body.nickname === 'string' ? body.nickname.trim().slice(0, 80) : undefined;
      }
      if ('avatarUrl' in body) {
        if (typeof body.avatarUrl === 'string' && body.avatarUrl.length <= 2_000_000) {
          updates.avatarUrl = body.avatarUrl;
        } else if (body.avatarUrl === undefined || body.avatarUrl === null || body.avatarUrl === '') {
          updates.avatarUrl = undefined;
        }
      }
      if (typeof body.greetByName === 'boolean') {
        updates.greetByName = body.greetByName;
      }

      const user = await updateUserProfileRecord(req.userEmail!, updates);
      res.json({ user });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update profile';
      res.status(500).json({ error: msg });
    }
  });

  app.patch('/api/settings', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const body = req.body ?? {};
      const updates: Partial<AppSettings> = {};
      if (typeof body.enableVoiceMode === 'boolean') updates.enableVoiceMode = body.enableVoiceMode;
      if (typeof body.enterToSend === 'boolean') updates.enterToSend = body.enterToSend;
      if (typeof body.responseAlerts === 'boolean') updates.responseAlerts = body.responseAlerts;
      if (typeof body.saveChatsLocally === 'boolean') {
        updates.saveChatsLocally = body.saveChatsLocally;
      }

      const settings = await updateUserSettingsRecord(req.userEmail!, updates);
      res.json({ settings });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save settings';
      res.status(500).json({ error: msg });
    }
  });

  // Chats & Messages
  app.post('/api/chats', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = asTrimmedString(req.body?.id, 180);
      const title = asTrimmedString(req.body?.title, 200) ?? 'New conversation';
      const groupRaw = req.body?.group;
      const group: ChatGroupKey = VALID_GROUPS.has(groupRaw) ? groupRaw : 'today';
      const projectId = asTrimmedString(req.body?.projectId, 180) ?? undefined;
      const updatedAt = asTrimmedString(req.body?.updatedAt, 64) ?? new Date().toISOString();

      const rawMsg = req.body?.message;
      const msgId = asTrimmedString(rawMsg?.id, 180);
      const msgContent = asTrimmedString(rawMsg?.content, 32000);
      const role = rawMsg?.role === 'assistant' ? 'assistant' : 'user';

      if (!id || !msgId || !msgContent) {
        res.status(400).json({ error: 'Invalid chat or message payload.' });
        return;
      }

      const message: ChatMessage = {
        id: msgId,
        role,
        content: msgContent,
        attachmentLabel: asTrimmedString(rawMsg?.attachmentLabel, 120) ?? undefined,
        createdAt: asTrimmedString(rawMsg?.createdAt, 64) ?? updatedAt,
      };

      await upsertChatAndMessage(req.userEmail!, { id, title, group, projectId, updatedAt }, message);
      res.status(201).json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save conversation';
      res.status(500).json({ error: msg });
    }
  });

  app.post(
    '/api/chats/:id/messages',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const chatId = asTrimmedString(req.params.id, 180);
        const msgId = asTrimmedString(req.body?.id, 180);
        const content = asTrimmedString(req.body?.content, 64000);
        const role = req.body?.role === 'user' ? 'user' : 'assistant';
        const createdAt = asTrimmedString(req.body?.createdAt, 64) ?? new Date().toISOString();

        if (!chatId || !msgId || !content) {
          res.status(400).json({ error: 'Invalid message payload.' });
          return;
        }

        const msg: ChatMessage = { id: msgId, role, content, createdAt };
        await saveAssistantReplyRecord(req.userEmail!, chatId, msg);
        res.status(201).json({ message: msg });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to save message';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.patch(
    '/api/chats/:chatId/messages/:messageId',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const chatId = asTrimmedString(req.params.chatId, 180);
        const messageId = asTrimmedString(req.params.messageId, 180);
        const content = asTrimmedString(req.body?.content, 32000);

        if (!chatId || !messageId || !content) {
          res.status(400).json({ error: 'Chat ID, message ID, and content are required.' });
          return;
        }

        await editUserMessageRecord(req.userEmail!, chatId, messageId, content);
        res.json({ ok: true });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to update message';
        res.status(500).json({ error: msg });
      }
    },
  );

  app.patch('/api/chats/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const chatId = asTrimmedString(req.params.id, 180);
      if (!chatId) {
        res.status(400).json({ error: 'Invalid chat ID.' });
        return;
      }

      const updates: { title?: string; isPinned?: boolean; clearDocument?: boolean } = {};
      if (typeof req.body?.title === 'string') {
        const cleanTitle = req.body.title.trim().slice(0, 200);
        if (cleanTitle) updates.title = cleanTitle;
      }
      if (typeof req.body?.isPinned === 'boolean') updates.isPinned = req.body.isPinned;
      if (req.body?.clearDocument === true) updates.clearDocument = true;

      await updateChatRecord(req.userEmail!, chatId, updates);
      res.json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update conversation';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/chats/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const chatId = asTrimmedString(req.params.id, 180);
      if (!chatId) {
        res.status(400).json({ error: 'Invalid chat ID.' });
        return;
      }
      await deleteChatRecord(req.userEmail!, chatId);
      res.json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete conversation';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/chats', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      await clearAllChatsRecord(req.userEmail!);
      res.json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to clear conversations';
      res.status(500).json({ error: msg });
    }
  });

  app.patch(
    '/api/messages/:id/feedback',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const messageId = asTrimmedString(req.params.id, 180);
        const rawFeedback = req.body?.feedback;
        const feedback: MessageFeedback =
          rawFeedback === 'like' || rawFeedback === 'dislike' ? rawFeedback : null;

        if (!messageId) {
          res.status(400).json({ error: 'Invalid message ID.' });
          return;
        }
        await updateMessageFeedbackRecord(req.userEmail!, messageId, feedback);
        res.json({ ok: true });
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'Failed to save feedback';
        res.status(500).json({ error: msg });
      }
    },
  );

  // Projects
  app.post('/api/projects', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = asTrimmedString(req.body?.id, 180);
      const name = asTrimmedString(req.body?.name, 160);
      const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 1000) : '';
      const instructions = typeof req.body?.instructions === 'string' ? req.body.instructions.trim().slice(0, 4000) : '';
      const chatIds = Array.isArray(req.body?.chatIds)
        ? req.body.chatIds.filter((v: unknown): v is string => typeof v === 'string')
        : [];
      const updatedAt = asTrimmedString(req.body?.updatedAt, 64) ?? new Date().toISOString();

      if (!id || !name) {
        res.status(400).json({ error: 'Project name is required.' });
        return;
      }

      const project: ProjectItem = { id, name, description, instructions, chatIds, updatedAt };
      await upsertProjectRecord(req.userEmail!, project);
      res.status(201).json({ project });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to create project';
      res.status(500).json({ error: msg });
    }
  });

  app.patch('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = asTrimmedString(req.params.id, 180);
      const name = asTrimmedString(req.body?.name, 160);
      const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 1000) : '';
      const instructions = typeof req.body?.instructions === 'string' ? req.body.instructions.trim().slice(0, 4000) : '';
      const chatIds = Array.isArray(req.body?.chatIds)
        ? req.body.chatIds.filter((v: unknown): v is string => typeof v === 'string')
        : [];
      const updatedAt = asTrimmedString(req.body?.updatedAt, 64) ?? new Date().toISOString();

      if (!id || !name) {
        res.status(400).json({ error: 'Invalid project update.' });
        return;
      }

      const project: ProjectItem = { id, name, description, instructions, chatIds, updatedAt };
      await upsertProjectRecord(req.userEmail!, project);
      res.json({ project });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update project';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/projects/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = asTrimmedString(req.params.id, 180);
      if (!id) {
        res.status(400).json({ error: 'Invalid project ID.' });
        return;
      }
      await deleteProjectRecord(req.userEmail!, id);
      res.json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete project';
      res.status(500).json({ error: msg });
    }
  });

  // Library
  app.post('/api/library', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = asTrimmedString(req.body?.id, 180);
      const title = asTrimmedString(req.body?.title, 200);
      const category = req.body?.category as LibraryCategory;
      const content = asTrimmedString(req.body?.content, 32000);
      const language = asTrimmedString(req.body?.language, 64) ?? undefined;
      const updatedAt = asTrimmedString(req.body?.updatedAt, 64) ?? new Date().toISOString();

      if (!id || !title || !content || !VALID_CATEGORIES.has(category)) {
        res.status(400).json({ error: 'Invalid library item payload.' });
        return;
      }

      await createLibraryItemRecord(req.userEmail!, {
        id,
        title,
        category,
        language,
        content,
        updatedAt,
        isCustom: true,
      });
      res.status(201).json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to save library item';
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/library/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = asTrimmedString(req.params.id, 180);
      if (!id) {
        res.status(400).json({ error: 'Invalid library item ID.' });
        return;
      }
      await deleteLibraryItemRecord(req.userEmail!, id);
      res.json({ ok: true });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to delete library item';
      res.status(500).json({ error: msg });
    }
  });

  // Gemini API routes
  app.post('/api/gemini/chat', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const chatId = asTrimmedString(req.body?.chatId, 180);
    const prompt = asTrimmedString(req.body?.prompt, 32000);
    const projectId = asTrimmedString(req.body?.projectId, 180) ?? undefined;
    const regenerateMessageId = asTrimmedString(req.body?.regenerateMessageId, 180) ?? undefined;
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!chatId || !prompt) {
      res.status(400).json({ error: 'Chat ID and prompt are required.' });
      return;
    }

    const history: HistoryTurnInput[] = rawHistory
      .filter(
        (item: unknown): item is HistoryTurnInput =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as HistoryTurnInput).role === 'user' ||
            (item as HistoryTurnInput).role === 'assistant') &&
          typeof (item as HistoryTurnInput).content === 'string' &&
          (item as HistoryTurnInput).content.trim().length > 0,
      )
      .slice(-24)
      .map((item: HistoryTurnInput) => ({
        role: item.role,
        content: item.content.slice(0, 16000),
      }));

    if (history.length === 0 || history[history.length - 1].content !== prompt) {
      history.push({ role: 'user', content: prompt });
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is missing. Add GEMINI_API_KEY in Settings > Secrets to generate AI responses.',
      });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      if (regenerateMessageId) {
        await deleteMessageRecord(req.userEmail!, chatId, regenerateMessageId);
      }

      const projectInstruction = await getProjectInstructionsForChat(
        req.userEmail!,
        chatId,
        projectId,
      );

      const fullReply = await streamGeminiChat({
        history,
        systemInstruction: projectInstruction,
        onDelta: (text) => {
          sendEvent({ type: 'delta', text });
        },
      });

      if (clientClosed) {
        if (!res.writableEnded) res.end();
        return;
      }

      const finalText = fullReply.trim();
      if (!finalText) {
        throw new Error('Gemini returned an empty response.');
      }

      const doc = extractSidePanelDocument(finalText);
      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now()}-assistant`,
        role: 'assistant',
        content: finalText,
        createdAt: new Date().toISOString(),
      };

      await saveAssistantReplyRecord(req.userEmail!, chatId, assistantMessage, doc);
      sendEvent({ type: 'done', message: assistantMessage, document: doc });
      res.end();
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to generate AI response.';
      console.error('[gemini/chat] error:', msg);
      sendEvent({ type: 'error', error: msg });
      if (!res.writableEnded) res.end();
    }
  });

  app.post('/api/gemini/voice', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const prompt = asTrimmedString(req.body?.prompt, 8000);
      if (!prompt) {
        res.status(400).json({ error: 'Voice prompt is required.' });
        return;
      }

      if (!isGeminiConfigured()) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is missing. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      let fullReply = '';
      await streamGeminiChat({
        history: [{ role: 'user', content: prompt }],
        systemInstruction:
          'You are responding in voice mode. Keep the reply conversational, clear, and concise (2-4 sentences unless code is requested).',
        onDelta: (chunk) => {
          fullReply += chunk;
        },
      });

      const content = fullReply.trim();
      if (!content) {
        res.status(502).json({ error: 'Gemini returned an empty voice response.' });
        return;
      }
      res.json({ content });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Voice response failed.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/gemini/title', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const chatId = asTrimmedString(req.body?.chatId, 180);
      const prompt = asTrimmedString(req.body?.prompt, 1200);
      if (!chatId || !prompt) {
        res.status(400).json({ error: 'Chat ID and prompt are required.' });
        return;
      }

      const title = await generateGeminiTitle(prompt);
      await updateChatRecord(req.userEmail!, chatId, { title });
      res.json({ title });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to generate title.';
      res.status(500).json({ error: msg });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Nova server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();

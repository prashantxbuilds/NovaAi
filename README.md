<div align="center">
  <img src="docs/images/nova-banner.svg" alt="Nova AI — Think clearly, chat faster." width="100%" />

  <br /><br />

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=0A0A0A" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/Express-4-18181B?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=0A0A0A" alt="Supabase" />
    <img src="https://img.shields.io/badge/Gemini-AI_Interactions-4ADE80?style=for-the-badge&logo=googlegemini&logoColor=0A0A0A" alt="Gemini API" />
  </p>

  <p>
    <a href="#-key-capabilities">Features</a> •
    <a href="#-architecture">Architecture</a> •
    <a href="#-quick-start">Quick Start</a> •
    <a href="#-environment-variables">Environment</a> •
    <a href="#-api-reference">API Reference</a>
  </p>
</div>

---

## ✨ Why Nova?

**Nova** is a calm, distraction-free AI workspace engineered for deep work—combining low-latency Gemini streaming, project-scoped system instructions, a reusable prompt & snippet library, and hands-free voice mode in a crisp monochrome-first interface.

---

## ⚡ Key Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <p>
        <img src="docs/images/icon-stream.svg" width="36" align="left" alt="Streaming" />
        <strong>Real-Time SSE Streaming</strong><br />
        <sub>Low-latency Server-Sent Events via <code>@google/genai</code> with automatic code-block extraction, message editing &amp; regeneration, and press-and-hold mobile/desktop message actions (Edit, Copy, Select text).</sub>
      </p>
    </td>
    <td width="50%" valign="top">
      <p>
        <img src="docs/images/icon-voice.svg" width="36" align="left" alt="Voice Mode" />
        <strong>Conversational Voice Mode</strong><br />
        <sub>Dictate prompts or talk hands-free with dedicated voice-optimized Gemini responses (<code>/api/gemini/voice</code>) and multi-language speech recognition support (<code>en-US</code> &amp; <code>hi-IN</code>).</sub>
      </p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <p>
        <img src="docs/images/icon-projects.svg" width="36" align="left" alt="Projects and Library" />
        <strong>Projects &amp; Reusable Library</strong><br />
        <sub>Group threads into Projects with custom system instructions injected into every reply, and save code snippets, documents, or prompts to your personal Library for one-click reuse.</sub>
      </p>
    </td>
    <td width="50%" valign="top">
      <p>
        <img src="docs/images/icon-auth.svg" width="36" align="left" alt="Auth and Persistence" />
        <strong>Dual-Layer Auth &amp; Persistence</strong><br />
        <sub><code>scrypt</code> password hashing, HMAC-SHA256 bearer sessions persisted across refreshes, Supabase Auth + PostgreSQL with Row Level Security, and automatic in-memory fallback when unconfigured.</sub>
      </p>
    </td>
  </tr>
</table>

---

## 🧭 Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (React 19 + Vite 8 + Tailwind v4)"]
    UI["Chat UI / Voice Mode / Modals"]
    API["src/lib/api.ts (SSE + REST)"]
    UI --> API
  end

  subgraph Server["Express Server (server.ts)"]
    Auth["server/auth.ts (scrypt + HMAC)"]
    Gemini["server/gemini.ts (@google/genai)"]
    Store["server/store.ts (Data Access)"]
  end

  subgraph Cloud["External Services"]
    GAPI["Gemini Interactions API"]
    SB["Supabase (Auth + PostgreSQL RLS)"]
    MEM["In-Memory Fallback Store"]
  end

  API -->|Bearer Token + SSE| Server
  Server --> Auth
  Gemini -->|Stream / Title / Voice| GAPI
  Store -->|Configured| SB
  Store -.->|No Env Keys| MEM
```

---

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/prashantxbuilds/NovaAi.git
cd NovaAi
```

### 2. Install dependencies

```bash
npm install --legacy-peer-deps
```

### 3. Configure environment & database

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

If using Supabase, run [supabase/schema.sql](supabase/schema.sql) inside your **Supabase Dashboard → SQL Editor** to create `nova_users`, `nova_projects`, `nova_chats`, `nova_messages`, and `nova_library_items` with RLS enabled.

### 4. Run in development

```bash
npm run dev
```

The Express + Vite middleware server starts at **http://localhost:3000**.

### 5. Type-check & production build

```bash
npm run lint   # tsc --noEmit
npm run build  # vite build -> dist/
```

---

## 🔐 Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GEMINI_API_KEY` | **Yes** | Google Gemini API key used server-side in `server/gemini.ts` |
| `SUPABASE_URL` | Optional | Your Supabase project URL (falls back to in-memory store if omitted) |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Supabase secret / service-role key (`sb_secret_...`) for server-side DB & Auth |
| `SESSION_SECRET` | Optional | 16+ char secret for HMAC-SHA256 session tokens (auto-generated if unset) |
| `APP_URL` | Optional | Base URL where the app is hosted (e.g. `http://localhost:3000`) |

---

## 🗂️ Project Structure

```text
NovaAi/
├── docs/images/           # README banner and custom SVG feature icons
├── server/
│   ├── auth.ts            # scrypt password hashing & HMAC-SHA256 session tokens
│   ├── gemini.ts          # Gemini streaming chat, voice replies, and title generation
│   └── store.ts           # Supabase PostgreSQL + Auth persistence & memory fallback
├── src/
│   ├── components/        # Chat, VoiceMode, Projects, Library, Settings, Auth, Welcome UI
│   ├── hooks/             # Theme, online status, and dismissable popover hooks
│   ├── lib/api.ts         # Typed REST + SSE client with persistent auth token
│   ├── types/chat.ts      # Shared TypeScript interfaces
│   └── App.tsx            # Root application state and workspace orchestration
├── supabase/schema.sql    # PostgreSQL schema with Row Level Security (RLS)
├── server.ts              # Express server + Vite dev middleware / static serving
└── vite.config.ts         # Vite + React + Tailwind v4 configuration
```

---

## 📡 API Reference

| Method & Endpoint | Auth | Purpose |
| :--- | :---: | :--- |
| `GET /api/health` | — | Returns `{ ok, geminiConfigured, supabaseConfigured }` |
| `POST /api/auth/signup` | — | Creates account in `nova_users` & Supabase Auth, returns session token |
| `POST /api/auth/login` | — | Verifies credentials and returns workspace snapshot + token |
| `GET /api/workspace` | Bearer | Restores user profile, settings, chats, projects, and library |
| `POST /api/chats` | Bearer | Creates a chat thread or appends a user message |
| `PATCH /api/chats/:chatId/messages/:messageId` | Bearer | Edits a user message and prunes subsequent replies |
| `POST /api/gemini/chat` | Bearer | Streams AI reply over `text/event-stream` (`delta`, `done`, `error`) |
| `POST /api/gemini/voice` | Bearer | Generates concise conversational reply for Voice Mode |
| `POST /api/gemini/title` | Bearer | Generates a 3–6 word title for new conversations |

---

<div align="center">
  <sub>Built with focus for writing, coding, and clear thinking.</sub>
</div>

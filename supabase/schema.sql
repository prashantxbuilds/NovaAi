-- Nova AI Chatbot — Supabase PostgreSQL Schema
-- Run this in your Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Users table (server-hashed passwords via scrypt, profile & preferences)
create table if not exists public.nova_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text,
  name text not null,
  nickname text,
  avatar_url text,
  greet_by_name boolean not null default true,
  settings jsonb not null default '{"enableSidePanel":true,"enableVoiceMode":true,"enterToSend":true,"responseAlerts":true,"saveChatsLocally":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Projects table
create table if not exists public.nova_projects (
  id text primary key,
  user_email text not null references public.nova_users(email) on delete cascade,
  name text not null,
  description text not null default '',
  instructions text not null default '',
  chat_ids jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_nova_projects_user on public.nova_projects (user_email, updated_at desc);

-- 3. Chats table
create table if not exists public.nova_chats (
  id text primary key,
  user_email text not null references public.nova_users(email) on delete cascade,
  title text not null,
  chat_group text not null default 'today',
  is_pinned boolean not null default false,
  project_id text,
  document jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_nova_chats_user on public.nova_chats (user_email, updated_at desc);

-- 4. Messages table
create table if not exists public.nova_messages (
  id text primary key,
  chat_id text not null references public.nova_chats(id) on delete cascade,
  user_email text not null references public.nova_users(email) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  feedback text check (feedback in ('like', 'dislike') or feedback is null),
  attachment_label text,
  created_at timestamptz not null default now()
);

create index if not exists idx_nova_messages_chat on public.nova_messages (chat_id, created_at asc);

-- 5. Saved library items table
create table if not exists public.nova_library_items (
  id text primary key,
  user_email text not null references public.nova_users(email) on delete cascade,
  title text not null,
  category text not null check (category in ('code', 'document', 'prompt')),
  language text,
  content text not null,
  chat_id text,
  chat_title text,
  is_custom boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists idx_nova_library_user on public.nova_library_items (user_email, updated_at desc);

-- Enable Row Level Security (server accesses using service_role key; keeps public anon key locked down)
alter table public.nova_users enable row level security;
alter table public.nova_projects enable row level security;
alter table public.nova_chats enable row level security;
alter table public.nova_messages enable row level security;
alter table public.nova_library_items enable row level security;

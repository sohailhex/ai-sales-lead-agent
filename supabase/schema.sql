-- Run once in the Supabase SQL editor (the local database runs it automatically).
create extension if not exists vector;

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  conversation_id text not null unique,
  name text,
  email text,
  company text,
  need text,
  service text,
  budget_usd integer,
  timeline_weeks integer,
  score integer not null default 0,
  tier text not null default 'cold',
  score_reasons text not null default '',
  replied boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id bigint generated always as identity primary key,
  conversation_id text not null,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation on messages (conversation_id, id);

create table if not exists emails (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete cascade,
  kind text not null default 'first',
  subject text not null,
  body text not null,
  status text not null default 'draft',
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (lead_id, kind)
);

create table if not exists documents (
  id bigint generated always as identity primary key,
  source text not null,
  content text not null,
  embedding vector(768)
);

-- Block Supabase's public API from reading these tables. The app connects directly.
alter table leads enable row level security;
alter table messages enable row level security;
alter table emails enable row level security;
alter table documents enable row level security;

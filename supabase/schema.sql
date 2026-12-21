-- Run this once in the Supabase SQL editor (or via the CLI) before first use.
-- It is safe to run again, including on a table made by an earlier version.
create table if not exists scraped_pages (
  id uuid primary key default gen_random_uuid(),
  source_url text not null,
  html text,             -- filled by recipes that return HTML
  html_length integer,
  data jsonb,            -- filled by recipes that return JSON
  scraped_at timestamptz not null default now()
);

-- Upgrade tables created before the data column existed.
alter table scraped_pages
  add column if not exists data jsonb,
  alter column html drop not null,
  alter column html_length drop not null;

-- Block access through the public API key. The endpoint uses the service role
-- key, which bypasses row level security, so it keeps working.
alter table scraped_pages enable row level security;

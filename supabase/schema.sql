-- Run this once in the Supabase SQL editor (or via the CLI) before first use.
create table if not exists scraped_pages (
  id uuid primary key default gen_random_uuid(),
  source_url text not null,
  html text not null,
  html_length integer not null,
  scraped_at timestamptz not null default now()
);

-- Block access through the public API key. The endpoint uses the service role
-- key, which bypasses row level security, so it keeps working.
alter table scraped_pages enable row level security;

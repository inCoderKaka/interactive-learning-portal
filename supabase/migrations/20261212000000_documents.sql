-- Versioned documents (req6 R3): one engine for resumes now and portfolios later.
--
-- documents:          one row per resume or portfolio. data = the whole Document (lib/career/docs.ts): kind, base or
--                     variant, parent, the base version a variant came from, title, target, the working draft.
-- document_versions:  saved snapshots. Immutable except for label and freeze (a version sent in an application is
--                     frozen so you always know what a company received). data = DocVersion.
-- Both are local-first on the client and merged per row: the newer data.updated wins. Deletes are tombstones.

create table public.documents (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  kind text not null check (kind in ('resume', 'portfolio')),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.document_versions (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (length(id) between 8 and 64),
  document_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index document_versions_doc_idx on public.document_versions (user_id, document_id);

alter table public.documents enable row level security;
alter table public.document_versions enable row level security;
create policy "own documents" on public.documents for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own document versions" on public.document_versions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.documents, public.document_versions from anon;
grant select, insert, update, delete on public.documents, public.document_versions to authenticated;

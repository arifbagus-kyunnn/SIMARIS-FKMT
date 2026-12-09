-- =====================================================================
-- SIMARIS FKMT-G v3 — Migrasi Tambahan Tabel Surat Masuk
-- Jalankan script ini di Supabase SQL Editor jika database v2 sudah ada
-- =====================================================================

create table if not exists public.incoming_letters (
  id uuid primary key default gen_random_uuid(),
  agenda_number text not null,
  letter_number text not null,
  received_date text not null,
  letter_date text not null,
  sender text not null,
  subject text not null,
  category text not null default 'Undangan',
  disposition text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_incoming_letters_received on public.incoming_letters(received_date desc);

alter table public.incoming_letters enable row level security;

drop policy if exists "Allow all on incoming_letters" on public.incoming_letters;
create policy "Allow all on incoming_letters"
  on public.incoming_letters for all to anon, authenticated using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.incoming_letters to anon, authenticated;

-- =====================================================================
-- SIMARIS FKMT-G v3 (Sistem Manajemen Sekretaris)
-- Schema Database PostgreSQL Lengkap untuk Supabase
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor -> Run
-- =====================================================================

-- 1. Pengaturan Profil Organisasi
create table if not exists public.organization_settings (
  id text primary key default 'default',
  org_name text not null default 'FORUM KOMUNIKASI MAHASISWA TOILI (FKMT)',
  org_city text not null default 'GORONTALO',
  org_short text not null default 'FKMT-G',
  secretariat_address text not null default 'Jl. K. H. Adam Zakaria, Kel. Wongkaditi, Kec. Kota Utara, Kab. Kota Gorontalo, Gorontalo',
  phone text not null default '0822-5934-2969',
  period text not null default '2026-2027',
  ketua_umum text not null default 'Amaliya Salsabilah',
  sekretaris_umum text not null default 'Bagus Arif Setiawan',
  updated_at timestamptz not null default now()
);

-- 2. Master Program Kerja / Kegiatan (Kalender Kerja FKMT-G)
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  bidang text not null,
  name text not null,
  code text not null unique,
  frequency text not null default 'Tahunan',
  default_theme text not null default '',
  default_location text not null default 'Gorontalo',
  ketua_panitia text not null default '',
  sekretaris_panitia text not null default '',
  created_at timestamptz not null default now()
);

-- 3. Master Penerima Surat (Pembina, Sekolah, Instansi, Alumni, Pemateri)
create table if not exists public.recipients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Pembina',
  institution text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

-- 4. Arsip Surat Keluar
create table if not exists public.letter_archives (
  id uuid primary key default gen_random_uuid(),
  sequence_number integer not null,
  letter_code text not null,
  full_number text not null,
  template_type text not null,
  activity_code text not null,
  activity_name text not null,
  subject text not null,
  recipient_name text not null,
  letter_date text not null,
  created_at timestamptz not null default now()
);

-- 5. Buku Agenda Surat Masuk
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

create index if not exists idx_letter_archives_created_at on public.letter_archives(created_at desc);
create index if not exists idx_letter_archives_sequence on public.letter_archives(sequence_number desc);
create index if not exists idx_incoming_letters_received on public.incoming_letters(received_date desc);

-- RLS Policies
alter table public.organization_settings enable row level security;
alter table public.activities enable row level security;
alter table public.recipients enable row level security;
alter table public.letter_archives enable row level security;
alter table public.incoming_letters enable row level security;

drop policy if exists "Allow all on organization_settings" on public.organization_settings;
create policy "Allow all on organization_settings"
  on public.organization_settings for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on activities" on public.activities;
create policy "Allow all on activities"
  on public.activities for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on recipients" on public.recipients;
create policy "Allow all on recipients"
  on public.recipients for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on letter_archives" on public.letter_archives;
create policy "Allow all on letter_archives"
  on public.letter_archives for all to anon, authenticated using (true) with check (true);

drop policy if exists "Allow all on incoming_letters" on public.incoming_letters;
create policy "Allow all on incoming_letters"
  on public.incoming_letters for all to anon, authenticated using (true) with check (true);

-- Grant eksplisit agar bebas error 42501
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.organization_settings to anon, authenticated;
grant select, insert, update, delete on table public.activities to anon, authenticated;
grant select, insert, update, delete on table public.recipients to anon, authenticated;
grant select, insert, update, delete on table public.letter_archives to anon, authenticated;
grant select, insert, update, delete on table public.incoming_letters to anon, authenticated;

-- Seed Profil Organisasi
insert into public.organization_settings (id) values ('default')
on conflict (id) do nothing;

-- Seed Kegiatan Kalender Kerja 2025-2026
insert into public.activities (bidang, name, code, frequency, default_theme, default_location, ketua_panitia, sekretaris_panitia)
values
  ('Pengembangan Organisasi', 'PABA (Penerimaan Anggota Baru)', 'PABA', 'Tahunan', 'Meneguhkan Loyalitas Dalam Mewujudkan Kader Yang Progresif, Militan, Dan Solutif', 'Desa Bonuo', 'Nurianti Lasahido', 'Bagus Arif Setiawan'),
  ('Pengembangan Organisasi', 'Latihan Dasar Kepemimpinan (LDK)', 'LDK', 'Tahunan', 'BERSATU DALAM KEKELUARGAAN, TANGGUH DALAM KEPEMIMPINAN', 'Kontrakan Saudara Firkan', 'Dhea Ananda', 'Della Julita'),
  ('Pengembangan Organisasi', 'SOSIALISASI', 'SOSIALISASI', 'Tahunan', 'Pengenalan FKMT Gorontalo kepada Calon Mahasiswa Baru', 'SMKN 1 MOILONG', 'Ikhwal', 'Della Julita'),
  ('Pengembangan Organisasi', 'MUSYAWARAH KERJA (MUSKER) KE-1', 'MUSKER', 'Tahunan', 'Sinergi Kepengurusan Mewujudkan Program Kerja Progresif', 'Badan Kesatuan Bangsa & Politik Provinsi Gorontalo', 'Mia Nur Ara', 'Dewi Fitriani'),
  ('Pengembangan Organisasi', 'REUNI AKBAR', 'REUNI', 'Tahunan', 'Merajut Silaturahmi Lintas Generasi FKMT Gorontalo', 'Gorontalo', '', ''),
  ('Pengembangan Organisasi', 'MAKRAB (Malam Keakraban)', 'MAKRAB', 'Tahunan', 'Mempererat Kekeluargaan Mahasiswa Toili di Perantauan', 'Gorontalo', '', ''),
  ('Pengembangan Organisasi', 'HARLA (Hari Lahir) FKMT', 'HARLA', 'Tahunan', 'Refleksi dan Kontribusi Nyata FKMT Gorontalo', 'Gorontalo', '', ''),
  ('Pengembangan Organisasi', 'MUBES (Musyawarah Besar)', 'MUBES', 'Tahunan', 'Estafet Kepemimpinan Menuju FKMT-G yang Berintegritas', 'Gorontalo', '', ''),
  ('Penalaran, Keilmuan dan Keagamaan', 'KAJIAN', 'KAJIAN', 'Bulanan', 'Kajian Rutin Intelektual Mahasiswa Toili', 'Sekretariat FKMT-G', '', ''),
  ('Penalaran, Keilmuan dan Keagamaan', 'BIMBINGAN BELAJAR', 'BIMBEL', 'Mingguan', 'Peningkatan Kapasitas Akademik Anggota FKMT-G', 'Sekretariat FKMT-G', '', ''),
  ('Penalaran, Keilmuan dan Keagamaan', 'LISAN (Literasi Santai)', 'LISAN', 'Bulanan', 'Membangun Budaya Baca dan Diskusi Kritis', 'Sekretariat FKMT-G', '', ''),
  ('Penalaran, Keilmuan dan Keagamaan', 'YASINAN', 'YASINAN', 'Mingguan', 'Yasinan dan Doa Bersama Keluarga Besar FKMT-G', 'Sekretariat FKMT-G', '', ''),
  ('Potensi Pengembangan Diri', 'FUTSAL', 'FUTSAL', 'Mingguan', 'Latihan Rutin Futsal FKMT-G', 'Lapangan Futsal Gorontalo', '', ''),
  ('Potensi Pengembangan Diri', 'VOLLY BALL', 'VOLLY', 'Mingguan', 'Latihan Rutin Bola Voli FKMT-G', 'Gorontalo', '', ''),
  ('Potensi Pengembangan Diri', 'BULU TANGKIS', 'BADMINTON', 'Mingguan', 'Latihan Rutin Bulu Tangkis FKMT-G', 'Gorontalo', '', ''),
  ('Potensi Pengembangan Diri', 'BAZAR FKMT', 'BAZAR', 'Bulanan', 'Penggalangan Dana Kreatif FKMT Gorontalo', 'Gorontalo', '', ''),
  ('Potensi Pengembangan Diri', 'FKMT SPORT', 'SPORT', 'Tahunan', 'Turnamen Olahraga Keluarga Besar FKMT-G', 'Gorontalo', '', ''),
  ('INFOKOM', 'FOTO KEPENGURUSAN & PUBLIKASI', 'INFOKOM', 'Tahunan', 'Dokumentasi Resmi Pengurus FKMT-G', 'Gorontalo', '', '')
on conflict (code) do nothing;

-- Seed Penerima: Pembina, Sekolah Sosialisasi, & Instansi
insert into public.recipients (name, category)
select name, category
from (values
  ('Ahmad Saiful Munir, S.Pd', 'Pembina'),
  ('Aini Khofifah, S.Pd', 'Pembina'),
  ('Rianto, S.Pd', 'Pembina'),
  ('Muhammad Iqbal, S.Sos', 'Pembina'),
  ('Pebriansah, S.Pd', 'Pembina'),
  ('Sucipto, S.Pd', 'Pembina'),
  ('Zikri Kholik Abduh, S.E', 'Pembina'),
  ('Andi Kurniadi, S.Pd', 'Pembina'),
  ('Hafid Saikhu Ridzo, S.T.', 'Pembina'),
  ('Eko Cahyono, S.Pd', 'Pembina'),
  ('Wiwid Sugiarto', 'Pembina'),
  ('Fhijay Kumar Panigoro', 'Pembina'),
  ('Madyono, S.Pd', 'Pembina'),
  ('Sandi Wahyudi, S.E', 'Pembina'),
  ('Wahyu Wironoto Utomo, S.Pd', 'Pembina'),
  ('Moh. Yasin', 'Pembina'),
  ('Pak Rahmat', 'Pembina'),
  ('Rahmat Syarifudin, S.Pd', 'Pembina'),
  ('Febrianto, S.E', 'Pembina'),
  ('Arif Setiawan, S.KM', 'Pembina'),
  ('Achmad Chossy, S.P', 'Pembina'),
  ('Sofyan A. Iswanto, S.Kom', 'Pembina'),
  ('Kepala Sekolah SMKN 1 MOILONG', 'Sekolah'),
  ('Kepala Sekolah SMAN 1 MOILONG', 'Sekolah'),
  ('Kepala Sekolah SMAN 2 TOILI', 'Sekolah'),
  ('Kepala Sekolah MA DARUL ULUM TOILI', 'Sekolah'),
  ('Kepala Sekolah SMAN 1 TOILI', 'Sekolah'),
  ('Kepala Sekolah SMK DARUSSALAM', 'Sekolah'),
  ('Kepala Sekolah MA IBNU KHALDUN', 'Sekolah'),
  ('Kepala Sekolah SMA 1 TOILI BARAT', 'Sekolah'),
  ('Kepala Sekolah SMK PERTAMBANGAN', 'Sekolah'),
  ('Kepala Sekolah SMAN TOLISU', 'Sekolah'),
  ('Kepala Sekolah MA BAKTI PERSADA', 'Sekolah'),
  ('Pimpinan Badan Kesatuan Bangsa & Politik Provinsi Gorontalo', 'Instansi')
) as v(name, category)
where not exists (select 1 from public.recipients r where r.name = v.name);

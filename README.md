# SIMARIS FKMT-G (Sistem Manajemen Sekretaris)

Aplikasi manajemen persuratan dan administrasi kesekretariatan **Forum Komunikasi Mahasiswa Toili (FKMT) Gorontalo** berbasis **Next.js 14**, **Supabase (PostgreSQL)**, dan siap di-deploy ke **Netlify**.

## Fitur Utama

1. **11 Template Siap Pakai (PDF/Print & Export `.docx`)**
   - **Batch Undangan + Permohonan Dana** (penomoran urut otomatis dari daftar pembina yang dicentang)
   - **Amplop Pembina / Tamu Massal** (ukuran Amplop DL landscape berkop FKMT-G)
   - **Surat Undangan (Satuan)** & **Surat Permohonan Dana (Satuan)**
   - **Surat Undangan Pemateri** (lengkap dengan judul materi)
   - **Peminjaman Lokasi (Paket 4 Lembar)**: Ayahanda Desa, Warga Desa + Lembar Persetujuan Warga/Tetangga, dan Tuan Tanah
   - **Daftar Hadir / Absensi Peserta** (Mode Umum & Mode Per Materi, jumlah baris fleksibel)
   - **Formulir Pendaftaran Peserta**, **Surat Izin Orang Tua/Wali** (dengan kotak Materai 10.000), **Surat Pernyataan**, dan **SOP Panitia & Peserta**
2. **Penomoran Surat Otomatis FKMT-G**: Format `[No Urut]/[A|B]/PP-[KODE_KEGIATAN]/FKMT-G/[Bulan Romawi]/[Tahun]`.
3. **Database Supabase + Fallback Lokal**: Terintegrasi dengan PostgreSQL Supabase (tersedia `supabase/schema.sql` berisi 18 program kerja Kalender Kerja 2025–2026 & 22 Pembina FKMT-G). Jika `.env.local` belum diisi, aplikasi otomatis berjalan di Mode Lokal (`localStorage`).

## Cara Menjalankan di Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

## Setup Database Supabase (Gratis)

1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** → **New Query**, salin seluruh isi file `supabase/schema.sql`, lalu klik **Run**.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key**.
4. Salin `.env.example` menjadi `.env.local`, lalu isi kedua nilai tersebut:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
5. Restart server (`npm run dev`). Indikator di kanan atas akan berubah menjadi **Supabase Cloud**.

## Cara Deploy ke Netlify

1. Push folder proyek ini ke repository GitHub kamu.
2. Buka [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import an existing project** → pilih repo GitHub.
3. Netlify otomatis membaca `netlify.toml` (`npm run build` dan `@netlify/plugin-nextjs`).
4. Masuk ke **Site configuration → Environment variables**, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Klik **Deploy site**.

## Tips Cetak PDF / Amplop

- Saat klik **Cetak / Simpan PDF**, pastikan opsi **Background graphics** aktif dan **Margins** diatur ke **None** pada dialog Print browser agar ukuran A4/F4 dan amplop presisi 100%.
- Jika ingin mengedit manual di Microsoft Word, klik **Download .DOCX** — logo resmi FKMT-G sudah tertanam otomatis di kop surat.

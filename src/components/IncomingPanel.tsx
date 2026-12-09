"use client";

import React, { useMemo, useState } from "react";
import { Inbox, Plus, Search, Trash2 } from "lucide-react";
import { IncomingCategory, IncomingLetter } from "@/types/simaris";

interface IncomingPanelProps {
  incoming: IncomingLetter[];
  orgShort: string;
  onAddIncoming: (entry: Omit<IncomingLetter, "id" | "created_at">) => Promise<void>;
  onDeleteIncoming: (id: string) => Promise<void>;
}

const CATEGORIES: IncomingCategory[] = [
  "Undangan",
  "Permohonan",
  "Pemberitahuan",
  "SK / Mandat",
  "Lainnya",
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function IncomingPanel({
  incoming,
  orgShort,
  onAddIncoming,
  onDeleteIncoming,
}: IncomingPanelProps) {
  const today = getTodayIso();
  const year = today.split("-")[0];
  const nextSeq = String(incoming.length + 1).padStart(2, "0");

  const [agendaNumber, setAgendaNumber] = useState(`${nextSeq}/SM/${orgShort}/${year}`);
  const [letterNumber, setLetterNumber] = useState("");
  const [receivedDate, setReceivedDate] = useState(today);
  const [letterDate, setLetterDate] = useState(today);
  const [sender, setSender] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<IncomingCategory>("Undangan");
  const [disposition, setDisposition] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("Semua");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return incoming.filter((item) => {
      if (catFilter !== "Semua" && item.category !== catFilter) return false;
      if (!q) return true;
      return (
        item.agenda_number.toLowerCase().includes(q) ||
        item.letter_number.toLowerCase().includes(q) ||
        item.sender.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.disposition.toLowerCase().includes(q)
      );
    });
  }, [incoming, query, catFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sender.trim() || !subject.trim()) return;
    setSaving(true);
    try {
      await onAddIncoming({
        agenda_number: agendaNumber.trim() || `${nextSeq}/SM/${orgShort}/${year}`,
        letter_number: letterNumber.trim() || "-",
        received_date: receivedDate,
        letter_date: letterDate,
        sender: sender.trim(),
        subject: subject.trim(),
        category,
        disposition: disposition.trim(),
        notes: notes.trim(),
      });
      const upcomingSeq = String(incoming.length + 2).padStart(2, "0");
      setAgendaNumber(`${upcomingSeq}/SM/${orgShort}/${year}`);
      setLetterNumber("");
      setSender("");
      setSubject("");
      setDisposition("");
      setNotes("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Form Catat Surat Masuk */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900">
          <Inbox className="h-4 w-4 text-emerald-700" />
          Catat Surat Masuk Baru
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">No. Agenda</label>
            <input
              type="text"
              value={agendaNumber}
              onChange={(e) => setAgendaNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Nomor Surat Pengirim
            </label>
            <input
              type="text"
              value={letterNumber}
              onChange={(e) => setLetterNumber(e.target.value)}
              placeholder="Contoh: 012/BEM-UNG/XII/2026"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tanggal Diterima
            </label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Tanggal Surat</label>
            <input
              type="date"
              value={letterDate}
              onChange={(e) => setLetterDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Asal Surat / Instansi Pengirim *
            </label>
            <input
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="Contoh: BEM Universitas Negeri Gorontalo / Pemda Banggai"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">Perihal *</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Contoh: Undangan Pelantikan Pengurus"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Kategori</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as IncomingCategory)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Disposisi / Tindak Lanjut
            </label>
            <input
              type="text"
              value={disposition}
              onChange={(e) => setDisposition(e.target.value)}
              placeholder="Contoh: Dihadiri Ketum & Sekum"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Keterangan (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan tambahan / lokasi file fisik"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      </form>

      {/* Daftar Surat Masuk */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Buku Agenda Surat Masuk ({filtered.length})
            </h2>
            <p className="text-xs text-slate-500">
              Otomatis masuk ke Laporan Akhir Kepengurusan (LPJ)
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="Semua">Semua Kategori</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari pengirim, perihal, nomor..."
                className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-sm"
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 py-10 text-center text-sm text-slate-500">
            Belum ada surat masuk tercatat. Gunakan form di atas untuk mencatat surat masuk.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 md:hidden">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-xs"
                >
                  <div className="mb-1 flex items-start justify-between gap-2">
                    <span className="font-mono font-bold text-emerald-900">
                      {item.agenda_number}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteIncoming(item.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="font-semibold text-slate-900">{item.subject}</p>
                  <p className="text-slate-600">Dari: {item.sender}</p>
                  <p className="text-slate-500">
                    No: {item.letter_number} • Terima: {item.received_date}
                  </p>
                  {item.disposition && (
                    <p className="mt-1 text-emerald-800">Disposisi: {item.disposition}</p>
                  )}
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">No. Agenda</th>
                    <th className="px-3 py-2.5">No. Surat</th>
                    <th className="px-3 py-2.5">Tgl Terima</th>
                    <th className="px-3 py-2.5">Pengirim</th>
                    <th className="px-3 py-2.5">Perihal</th>
                    <th className="px-3 py-2.5">Disposisi</th>
                    <th className="px-3 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-semibold text-emerald-900">
                        {item.agenda_number}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-700">{item.letter_number}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">
                        {item.received_date}
                      </td>
                      <td className="px-3 py-2 font-medium text-slate-800">{item.sender}</td>
                      <td className="px-3 py-2 text-slate-700">
                        <div>{item.subject}</div>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-600">
                        {item.disposition || "-"}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteIncoming(item.id)}
                          className="text-slate-400 hover:text-rose-600"
                          title="Hapus surat masuk"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

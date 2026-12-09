"use client";

import React, { useMemo, useState } from "react";
import { Archive, Search, Trash2 } from "lucide-react";
import { LetterArchive } from "@/types/simaris";

interface ArchivePanelProps {
  archives: LetterArchive[];
  onDeleteArchive: (id: string) => Promise<void>;
}

export function ArchivePanel({ archives, onDeleteArchive }: ArchivePanelProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return archives;
    return archives.filter(
      (a) =>
        a.full_number.toLowerCase().includes(q) ||
        a.recipient_name.toLowerCase().includes(q) ||
        a.activity_name.toLowerCase().includes(q) ||
        a.subject.toLowerCase().includes(q)
    );
  }, [archives, query]);

  const maxNumber = useMemo(
    () => archives.reduce((max, item) => Math.max(max, item.sequence_number), 0),
    [archives]
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Archive className="h-4 w-4 text-emerald-700" />
            Buku Agenda Surat Keluar ({archives.length})
          </h2>
          <p className="text-xs text-slate-500">
            Nomor urut terakhir tercatat:{" "}
            <strong className="text-slate-800">{maxNumber || "Belum ada"}</strong>
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor, penerima, kegiatan..."
            className="w-full rounded-lg border border-slate-300 py-1.5 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center text-sm text-slate-500">
          Belum ada arsip surat keluar. Klik <strong>Arsip</strong> di halaman Buat Surat untuk
          mencatat nomor surat secara otomatis.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-2.5 md:hidden">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-xs"
              >
                <div className="mb-1 flex items-start justify-between gap-2">
                  <span className="font-mono font-bold text-emerald-900">{item.full_number}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteArchive(item.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="font-semibold text-slate-900">{item.subject}</p>
                <p className="text-slate-600">Kepada: {item.recipient_name}</p>
                <p className="text-slate-500">
                  {item.activity_code} • {item.letter_date}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">Nomor Surat</th>
                  <th className="px-3 py-2.5">Perihal</th>
                  <th className="px-3 py-2.5">Penerima</th>
                  <th className="px-3 py-2.5">Kegiatan</th>
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="px-3 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-semibold text-emerald-900">
                      {item.full_number}
                    </td>
                    <td className="px-3 py-2 font-medium text-slate-800">{item.subject}</td>
                    <td className="px-3 py-2 text-slate-700">{item.recipient_name}</td>
                    <td className="px-3 py-2 text-xs text-slate-600">{item.activity_code}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">
                      {item.letter_date}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteArchive(item.id)}
                        className="text-slate-400 hover:text-rose-600"
                        title="Hapus arsip"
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
  );
}

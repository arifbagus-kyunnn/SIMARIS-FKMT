"use client";

import React, { useMemo, useState } from "react";
import { Download, FileBarChart2, Loader2, Printer } from "lucide-react";
import { IncomingLetter, LetterArchive, OrganizationSettings } from "@/types/simaris";
import { formatIndonesianDate } from "@/lib/numbering";
import { KopSurat } from "@/components/KopSurat";
import { exportReportToDocx } from "@/lib/report-docx-exporter";

interface ReportPanelProps {
  org: OrganizationSettings;
  incoming: IncomingLetter[];
  outgoing: LetterArchive[];
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function ReportPanel({ org, incoming, outgoing }: ReportPanelProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [periodLabel, setPeriodLabel] = useState(org.period || "2026-2027");
  const [reportDateIso, setReportDateIso] = useState(getTodayIso());
  const [exporting, setExporting] = useState(false);

  const filteredIncoming = useMemo(() => {
    return incoming.filter((item) => {
      if (startDate && item.received_date < startDate) return false;
      if (endDate && item.received_date > endDate) return false;
      return true;
    });
  }, [incoming, startDate, endDate]);

  const filteredOutgoing = useMemo(() => {
    return outgoing.filter((item) => {
      if (startDate && item.letter_date < startDate) return false;
      if (endDate && item.letter_date > endDate) return false;
      return true;
    });
  }, [outgoing, startDate, endDate]);

  const handleExportDocx = async () => {
    setExporting(true);
    try {
      await exportReportToDocx({
        org,
        incoming: filteredIncoming,
        outgoing: filteredOutgoing,
        periodLabel,
        reportDateIso,
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <style
        dangerouslySetInnerHTML={{
          __html: `@media print { @page { size: 210mm 297mm; margin: 0; } }`,
        }}
      />

      {/* Filter & Statistik */}
      <div className="no-print space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <FileBarChart2 className="h-4 w-4 text-emerald-700" />
              Laporan Persuratan Akhir Kepengurusan (LPJ)
            </h2>
            <p className="text-xs text-slate-500">
              Rekap otomatis Surat Masuk &amp; Surat Keluar siap cetak PDF atau export Word (.docx)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportDocx}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Download LPJ .DOCX
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Printer className="h-4 w-4" />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>

        {/* Kartu Ringkasan */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-3">
            <p className="text-[11px] font-medium text-emerald-800">Surat Masuk</p>
            <p className="mt-0.5 text-xl font-bold text-emerald-950">{filteredIncoming.length}</p>
          </div>
          <div className="rounded-lg border border-blue-100 bg-blue-50/70 p-3">
            <p className="text-[11px] font-medium text-blue-800">Surat Keluar</p>
            <p className="mt-0.5 text-xl font-bold text-blue-950">{filteredOutgoing.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-medium text-slate-600">Total Persuratan</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900">
              {filteredIncoming.length + filteredOutgoing.length}
            </p>
          </div>
        </div>

        {/* Filter Periode */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Label Periode LPJ
            </label>
            <input
              type="text"
              value={periodLabel}
              onChange={(e) => setPeriodLabel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Dari Tanggal (Opsional)
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Sampai Tanggal (Opsional)
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Tanggal Pengesahan LPJ
            </label>
            <input
              type="date"
              value={reportDateIso}
              onChange={(e) => setReportDateIso(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Dokumen Pratinjau & Cetak LPJ */}
      <div className="overflow-x-auto rounded-xl bg-slate-200/70 p-3 sm:p-6 print:overflow-visible print:bg-white print:p-0">
        <div className="doc-report-sheet mx-auto bg-white font-serif text-[10.5pt] leading-snug text-black shadow-md ring-1 ring-slate-200 print:shadow-none print:ring-0">
          <KopSurat org={org} mode="pengurus" activityName="" />

          <div className="mb-4 text-center">
            <h2 className="text-[12.5pt] font-bold">LAPORAN PERSURATAN KESEKRETARIATAN</h2>
            <p className="text-[11.5pt] font-bold uppercase">
              PERIODE KEPENGURUSAN {periodLabel}
            </p>
            {(startDate || endDate) && (
              <p className="mt-0.5 text-[10pt] italic">
                Rentang: {startDate || "Awal"} s.d. {endDate || "Sekarang"}
              </p>
            )}
          </div>

          <p className="mb-4 text-[10.5pt]">
            Ringkasan: <strong>Surat Masuk: {filteredIncoming.length}</strong> |{" "}
            <strong>Surat Keluar: {filteredOutgoing.length}</strong> |{" "}
            <strong>Total Keseluruhan: {filteredIncoming.length + filteredOutgoing.length}</strong>
          </p>

          {/* A. Surat Masuk */}
          <h3 className="mb-2 text-[11pt] font-bold">A. REKAPITULASI SURAT MASUK</h3>
          <table className="mb-6 w-full border-collapse border border-black text-[9.5pt]">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100">
                <th className="w-8 border border-black px-1.5 py-1.5 text-center">No</th>
                <th className="border border-black px-1.5 py-1.5 text-left">No. Agenda</th>
                <th className="border border-black px-1.5 py-1.5 text-left">No. Surat</th>
                <th className="w-20 border border-black px-1.5 py-1.5 text-center">Tgl Terima</th>
                <th className="border border-black px-1.5 py-1.5 text-left">Pengirim</th>
                <th className="border border-black px-1.5 py-1.5 text-left">Perihal</th>
                <th className="border border-black px-1.5 py-1.5 text-left">Disposisi</th>
              </tr>
            </thead>
            <tbody>
              {filteredIncoming.length === 0 ? (
                <tr>
                  <td colSpan={7} className="border border-black py-3 text-center italic">
                    Tidak ada data surat masuk pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredIncoming.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="border border-black px-1.5 py-1 text-center">{idx + 1}</td>
                    <td className="border border-black px-1.5 py-1">{item.agenda_number}</td>
                    <td className="border border-black px-1.5 py-1">{item.letter_number}</td>
                    <td className="border border-black px-1.5 py-1 text-center">
                      {item.received_date}
                    </td>
                    <td className="border border-black px-1.5 py-1">{item.sender}</td>
                    <td className="border border-black px-1.5 py-1">{item.subject}</td>
                    <td className="border border-black px-1.5 py-1">{item.disposition || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* B. Surat Keluar */}
          <h3 className="mb-2 text-[11pt] font-bold">B. REKAPITULASI SURAT KELUAR</h3>
          <table className="mb-8 w-full border-collapse border border-black text-[9.5pt]">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100">
                <th className="w-8 border border-black px-1.5 py-1.5 text-center">No</th>
                <th className="border border-black px-1.5 py-1.5 text-left">Nomor Surat</th>
                <th className="w-20 border border-black px-1.5 py-1.5 text-center">Tanggal</th>
                <th className="w-20 border border-black px-1.5 py-1.5 text-center">Kegiatan</th>
                <th className="border border-black px-1.5 py-1.5 text-left">Perihal</th>
                <th className="border border-black px-1.5 py-1.5 text-left">Penerima</th>
              </tr>
            </thead>
            <tbody>
              {filteredOutgoing.length === 0 ? (
                <tr>
                  <td colSpan={6} className="border border-black py-3 text-center italic">
                    Tidak ada data surat keluar pada periode ini.
                  </td>
                </tr>
              ) : (
                filteredOutgoing.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="border border-black px-1.5 py-1 text-center">{idx + 1}</td>
                    <td className="border border-black px-1.5 py-1">{item.full_number}</td>
                    <td className="border border-black px-1.5 py-1 text-center">
                      {item.letter_date}
                    </td>
                    <td className="border border-black px-1.5 py-1 text-center">
                      {item.activity_code}
                    </td>
                    <td className="border border-black px-1.5 py-1">{item.subject}</td>
                    <td className="border border-black px-1.5 py-1">{item.recipient_name}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pengesahan */}
          <div className="mt-8 grid grid-cols-2 gap-8 text-center text-[11pt] break-inside-avoid">
            <div>
              <p>Mengetahui,</p>
              <p>Ketua Umum {org.org_short}</p>
              <div className="h-16" />
              <p className="font-bold underline">{org.ketua_umum}</p>
            </div>
            <div>
              <p>Gorontalo, {formatIndonesianDate(reportDateIso)}</p>
              <p>Sekretaris Umum {org.org_short}</p>
              <div className="h-16" />
              <p className="font-bold underline">{org.sekretaris_umum}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

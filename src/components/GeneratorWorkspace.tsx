"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Printer,
  Archive,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Loader2,
  FileText,
  Eye,
  SlidersHorizontal,
} from "lucide-react";
import {
  Activity,
  DocumentFormState,
  LetterArchive,
  OrganizationSettings,
  Recipient,
  TemplateType,
} from "@/types/simaris";
import { TEMPLATE_CATALOG } from "@/data/defaults";
import { buildLetterNumber, formatIndonesianMonthYear } from "@/lib/numbering";
import { exportDocumentToDocx } from "@/lib/docx-exporter";
import { DocumentPreview } from "@/components/DocumentPreview";

interface GeneratorWorkspaceProps {
  org: OrganizationSettings;
  activities: Activity[];
  recipients: Recipient[];
  form: DocumentFormState;
  setForm: React.Dispatch<React.SetStateAction<DocumentFormState>>;
  onArchiveCreated: (entries: Omit<LetterArchive, "id" | "created_at">[]) => Promise<void>;
}

export function GeneratorWorkspace({
  org,
  activities,
  recipients,
  form,
  setForm,
  onArchiveCreated,
}: GeneratorWorkspaceProps) {
  const [exporting, setExporting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [recipientFilter, setRecipientFilter] = useState<string>("Semua");
  const [mobileView, setMobileView] = useState<"editor" | "preview">("editor");
  const [zoomMode, setZoomMode] = useState<"fit" | "75" | "100">("fit");
  const [autoScale, setAutoScale] = useState(1);
  const [toast, setToast] = useState<string | null>(null);

  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const availableWidth = el.clientWidth - 24;
      const paperPx = form.template === "amplop_batch" ? 832 : 794; // 220mm vs 210mm at 96dpi
      if (availableWidth > 0 && availableWidth < paperPx) {
        setAutoScale(Math.max(0.35, Number((availableWidth / paperPx).toFixed(3))));
      } else {
        setAutoScale(1);
      }
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, [form.template, mobileView]);

  const appliedScale = zoomMode === "fit" ? autoScale : zoomMode === "75" ? 0.75 : 1;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const isBatchTemplate =
    form.template === "batch_undangan_dana" || form.template === "amplop_batch";
  const needsNumbering = [
    "undangan",
    "permohonan_dana",
    "batch_undangan_dana",
    "undangan_pemateri",
    "sosialisasi_sekolah",
    "peminjaman_fasilitas",
    "peminjaman_lokasi",
  ].includes(form.template);

  const filteredRecipients = useMemo(() => {
    if (recipientFilter === "Semua") return recipients;
    return recipients.filter((r) => r.category === recipientFilter);
  }, [recipients, recipientFilter]);

  const pageCountEstimate = useMemo(() => {
    const count = Math.max(1, form.selectedRecipientIds.length);
    if (form.template === "batch_undangan_dana") return count * 2;
    if (form.template === "amplop_batch") return count;
    if (form.template === "sosialisasi_sekolah") {
      return form.includeSocializationAttachment ? 2 : 1;
    }
    if (form.template === "peminjaman_fasilitas") {
      return form.includeFacilityAttachment ? 2 : 1;
    }
    if (form.template === "peminjaman_lokasi") {
      if (form.locationVariant === "semua_paket") return 4;
      if (form.locationVariant === "warga_dan_persetujuan") return 2;
      return 1;
    }
    return 1;
  }, [
    form.template,
    form.selectedRecipientIds.length,
    form.locationVariant,
    form.includeSocializationAttachment,
    form.includeFacilityAttachment,
  ]);

  const handleSelectActivity = (code: string) => {
    const act = activities.find((a) => a.code === code);
    if (!act) return;
    setForm((prev) => ({
      ...prev,
      activityCode: act.code,
      activityName: act.name,
      theme: act.default_theme || prev.theme,
      eventLocation: act.default_location || prev.eventLocation,
      ketuaPanitia: act.ketua_panitia || prev.ketuaPanitia,
      sekretarisPanitia: act.sekretaris_panitia || prev.sekretarisPanitia,
    }));
  };

  const handleSelectTemplate = (tpl: TemplateType) => {
    const meta = TEMPLATE_CATALOG.find((t) => t.id === tpl);
    setForm((prev) => {
      const next: DocumentFormState = {
        ...prev,
        template: tpl,
        letterClass: meta?.defaultClass ?? prev.letterClass,
        paperSize:
          tpl === "amplop_batch"
            ? "AMPLOP"
            : prev.paperSize === "AMPLOP"
            ? "A4"
            : prev.paperSize,
      };
      if (tpl === "sosialisasi_sekolah") {
        next.activityCode = "SOSIALISASI";
        next.activityName = "SOSIALISASI";
        next.letterCity = "Toili";
        next.headerYear = prev.letterDateIso.split("-")[0] || "2026";
        next.singleRecipient = "Kepala Sekolah SMKN 1 MOILONG";
        next.eventLocation = "SMKN 1 MOILONG";
        next.ketuaPanitia = "Ikhwal";
        next.sekretarisPanitia = "Della Julita";
      } else if (tpl === "peminjaman_fasilitas") {
        next.activityCode = "MUSKER";
        next.activityName = "MUSYAWARAH KERJA (MUSKER) KE-1";
        next.letterCity = "Gorontalo";
        next.headerYear = "";
        next.singleRecipient = "Pimpinan Badan Kesatuan Bangsa & Politik Provinsi Gorontalo";
        next.eventLocation = "Badan Kesatuan Bangsa & Politik Provinsi Gorontalo";
        next.ketuaPanitia = "Mia Nur Ara";
        next.sekretarisPanitia = "Dewi Fitriani";
      }
      return next;
    });
  };

  const toggleRecipient = (id: string) => {
    setForm((prev) => {
      const exists = prev.selectedRecipientIds.includes(id);
      return {
        ...prev,
        selectedRecipientIds: exists
          ? prev.selectedRecipientIds.filter((item) => item !== id)
          : [...prev.selectedRecipientIds, id],
      };
    });
  };

  const selectFilteredRecipients = () => {
    setForm((prev) => ({
      ...prev,
      selectedRecipientIds: filteredRecipients.map((r) => r.id),
    }));
  };

  const clearAllRecipients = () => {
    setForm((prev) => ({ ...prev, selectedRecipientIds: [] }));
  };

  const handleExportDocx = async () => {
    setExporting(true);
    try {
      await exportDocumentToDocx(org, form, recipients);
      showToast("File .docx berhasil diunduh.");
    } catch (err) {
      console.error(err);
      showToast("Gagal membuat file .docx.");
    } finally {
      setExporting(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const handleSaveArchive = async () => {
    if (!needsNumbering) {
      showToast("Template ini tidak menggunakan nomor surat keluar.");
      return;
    }
    setArchiving(true);
    try {
      const entries: Omit<LetterArchive, "id" | "created_at">[] = [];
      let seq = form.startNumber;
      const selected = recipients.filter((r) => form.selectedRecipientIds.includes(r.id));
      const names =
        selected.length > 0
          ? selected.map((r) => r.name)
          : [form.singleRecipient || "(Tanpa Nama)"];

      if (form.template === "batch_undangan_dana") {
        for (const name of names) {
          entries.push({
            sequence_number: seq,
            letter_code: form.letterClass,
            full_number: buildLetterNumber({
              sequenceNumber: seq++,
              letterClass: form.letterClass,
              activityCode: form.activityCode,
              orgShort: org.org_short,
              isoDate: form.letterDateIso,
            }),
            template_type: "undangan",
            activity_code: form.activityCode,
            activity_name: form.activityName,
            subject: "Undangan",
            recipient_name: name,
            letter_date: form.letterDateIso,
          });
          entries.push({
            sequence_number: seq,
            letter_code: form.letterClass,
            full_number: buildLetterNumber({
              sequenceNumber: seq++,
              letterClass: form.letterClass,
              activityCode: form.activityCode,
              orgShort: org.org_short,
              isoDate: form.letterDateIso,
            }),
            template_type: "permohonan_dana",
            activity_code: form.activityCode,
            activity_name: form.activityName,
            subject: "Permohonan Dana",
            recipient_name: name,
            letter_date: form.letterDateIso,
          });
        }
      } else if (form.template === "peminjaman_lokasi") {
        const targets: string[] = [];
        if (form.locationVariant === "ayahanda_desa" || form.locationVariant === "semua_paket") {
          targets.push(`Ayahanda ${form.villageName}`);
        }
        if (
          form.locationVariant === "warga_dan_persetujuan" ||
          form.locationVariant === "semua_paket"
        ) {
          targets.push(`Warga ${form.villageName}, ${form.hamletName}`);
        }
        if (form.locationVariant === "tuan_tanah" || form.locationVariant === "semua_paket") {
          targets.push("Tuan Tanah");
        }
        for (const target of targets) {
          entries.push({
            sequence_number: seq,
            letter_code: "B",
            full_number: buildLetterNumber({
              sequenceNumber: seq++,
              letterClass: "B",
              activityCode: form.activityCode,
              orgShort: org.org_short,
              isoDate: form.letterDateIso,
            }),
            template_type: "peminjaman_lokasi",
            activity_code: form.activityCode,
            activity_name: form.activityName,
            subject: "Permohonan Izin",
            recipient_name: target,
            letter_date: form.letterDateIso,
          });
        }
      } else {
        const subjectMap: Record<string, string> = {
          undangan: "Undangan",
          permohonan_dana: "Permohonan Dana",
          undangan_pemateri: `Undangan Pemateri (${form.materialTitle || "-"})`,
          sosialisasi_sekolah: "Permohonan Sosialisasi",
          peminjaman_fasilitas: "Peminjaman Fasilitas",
        };
        const codeClass =
          form.template === "sosialisasi_sekolah" || form.template === "peminjaman_fasilitas"
            ? "B"
            : form.letterClass;
        entries.push({
          sequence_number: seq,
          letter_code: codeClass,
          full_number: buildLetterNumber({
            sequenceNumber: seq++,
            letterClass: codeClass,
            activityCode: form.activityCode,
            orgShort: org.org_short,
            isoDate: form.letterDateIso,
          }),
          template_type: form.template,
          activity_code: form.activityCode,
          activity_name: form.activityName,
          subject: subjectMap[form.template] || form.template,
          recipient_name: form.singleRecipient || "(Tanpa Nama)",
          letter_date: form.letterDateIso,
        });
      }

      await onArchiveCreated(entries);
      setForm((prev) => ({ ...prev, startNumber: seq }));
      showToast(`${entries.length} surat tersimpan ke Arsip. Nomor berikutnya: ${seq}`);
    } finally {
      setArchiving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Switcher Khusus HP / Tablet */}
      <div className="no-print flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("editor")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobileView === "editor"
              ? "bg-emerald-700 text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Edit Form Surat
        </button>
        <button
          type="button"
          onClick={() => setMobileView("preview")}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            mobileView === "preview"
              ? "bg-emerald-700 text-white"
              : "text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Lihat Pratinjau ({pageCountEstimate} hal)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* PANEL KIRI: EDITOR FORM */}
        <aside
          className={`no-print space-y-5 lg:col-span-5 xl:col-span-4 ${
            mobileView === "preview" ? "hidden lg:block" : "block"
          }`}
        >
          {toast && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
              {toast}
            </div>
          )}

          {/* 1. Pilih Template & Kegiatan */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
              <FileText className="h-4 w-4 text-emerald-700" />
              1. Template &amp; Kegiatan
            </h2>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Jenis Dokumen / Template
                </label>
                <select
                  value={form.template}
                  onChange={(e) => handleSelectTemplate(e.target.value as TemplateType)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {["Massal (Batch)", "Surat Kepanitiaan", "Administrasi Peserta"].map((group) => (
                    <optgroup key={group} label={group}>
                      {TEMPLATE_CATALOG.filter((t) => t.group === group).map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Preset Kegiatan (Kalender Kerja FKMT-G)
                </label>
                <select
                  value={form.activityCode}
                  onChange={(e) => handleSelectActivity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                >
                  {activities.map((a) => (
                    <option key={a.id} value={a.code}>
                      [{a.code}] {a.name} — {a.bidang}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Nama Kegiatan di Kop
                  </label>
                  <input
                    type="text"
                    value={form.activityName}
                    onChange={(e) => setForm({ ...form, activityName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Tahun Kop
                  </label>
                  <input
                    type="text"
                    value={form.headerYear}
                    onChange={(e) => setForm({ ...form, headerYear: e.target.value })}
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Ukuran Kertas
                </label>
                <select
                  value={form.paperSize}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      paperSize: e.target.value as DocumentFormState["paperSize"],
                    })
                  }
                  disabled={form.template === "amplop_batch"}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm disabled:bg-slate-100"
                >
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="F4">F4 / Folio (215 × 330 mm)</option>
                  {form.template === "amplop_batch" && (
                    <option value="AMPLOP">Amplop DL (220 × 110 mm)</option>
                  )}
                </select>
              </div>
            </div>
          </section>

          {/* 2. Penomoran & Waktu */}
          {needsNumbering && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">
                2. Nomor Surat, Tema &amp; Jadwal
              </h2>
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      No. Urut Awal
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.startNumber}
                      onChange={(e) =>
                        setForm({ ...form, startNumber: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Kode (A/B)
                    </label>
                    <select
                      value={form.letterClass}
                      onChange={(e) =>
                        setForm({ ...form, letterClass: e.target.value as "A" | "B" })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      <option value="A">A (Internal)</option>
                      <option value="B">B (Eksternal)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Lampiran
                    </label>
                    <input
                      type="text"
                      value={form.attachment}
                      onChange={(e) => setForm({ ...form, attachment: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Kota Surat
                    </label>
                    <input
                      type="text"
                      value={form.letterCity}
                      onChange={(e) => setForm({ ...form, letterCity: e.target.value })}
                      placeholder="Gorontalo / Toili"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Tanggal Surat
                    </label>
                    <input
                      type="date"
                      value={form.letterDateIso}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          letterDateIso: e.target.value,
                          monthYearLabel: formatIndonesianMonthYear(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>

                {!["peminjaman_lokasi", "sosialisasi_sekolah", "peminjaman_fasilitas"].includes(
                  form.template
                ) && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Tema Kegiatan
                    </label>
                    <textarea
                      rows={2}
                      value={form.theme}
                      onChange={(e) => setForm({ ...form, theme: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                )}

                {form.template === "undangan_pemateri" && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Judul Materi
                    </label>
                    <input
                      type="text"
                      value={form.materialTitle}
                      onChange={(e) => setForm({ ...form, materialTitle: e.target.value })}
                      placeholder="Contoh: Wawasan Kebangsaan dan Ideologi"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                )}

                {form.template === "sosialisasi_sekolah" && (
                  <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.includeSocializationAttachment}
                          onChange={(e) =>
                            setForm({ ...form, includeSocializationAttachment: e.target.checked })
                          }
                        />
                        Sertakan Lampiran 1 (Jadwal)
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            socializationSchedule: [
                              ...form.socializationSchedule,
                              { dateLabel: "", schools: "" },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Baris
                      </button>
                    </div>
                    {form.includeSocializationAttachment && (
                      <div className="max-h-48 space-y-1.5 overflow-y-auto">
                        {form.socializationSchedule.map((row, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-1">
                            <input
                              type="text"
                              value={row.dateLabel}
                              onChange={(e) => {
                                const next = [...form.socializationSchedule];
                                next[idx] = { ...next[idx], dateLabel: e.target.value };
                                setForm({ ...form, socializationSchedule: next });
                              }}
                              placeholder="Hari, Tanggal"
                              className="col-span-5 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              value={row.schools}
                              onChange={(e) => {
                                const next = [...form.socializationSchedule];
                                next[idx] = { ...next[idx], schools: e.target.value };
                                setForm({ ...form, socializationSchedule: next });
                              }}
                              placeholder="Nama Sekolah"
                              className="col-span-6 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  socializationSchedule: form.socializationSchedule.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                              className="col-span-1 flex items-center justify-center text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {form.template === "peminjaman_fasilitas" && (
                  <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.includeFacilityAttachment}
                          onChange={(e) =>
                            setForm({ ...form, includeFacilityAttachment: e.target.checked })
                          }
                        />
                        Sertakan Lampiran Fasilitas
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            facilityItems: [...form.facilityItems, { name: "", quantity: "" }],
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Item
                      </button>
                    </div>
                    {form.includeFacilityAttachment && (
                      <div className="max-h-48 space-y-1.5 overflow-y-auto">
                        {form.facilityItems.map((item, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-1">
                            <input
                              type="text"
                              value={item.name}
                              onChange={(e) => {
                                const next = [...form.facilityItems];
                                next[idx] = { ...next[idx], name: e.target.value };
                                setForm({ ...form, facilityItems: next });
                              }}
                              placeholder="Nama Fasilitas"
                              className="col-span-7 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            />
                            <input
                              type="text"
                              value={item.quantity}
                              onChange={(e) => {
                                const next = [...form.facilityItems];
                                next[idx] = { ...next[idx], quantity: e.target.value };
                                setForm({ ...form, facilityItems: next });
                              }}
                              placeholder="Jumlah"
                              className="col-span-4 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  facilityItems: form.facilityItems.filter((_, i) => i !== idx),
                                })
                              }
                              className="col-span-1 flex items-center justify-center text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {form.template === "peminjaman_lokasi" && (
                  <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Varian Surat Izin Lokasi
                      </label>
                      <select
                        value={form.locationVariant}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            locationVariant: e.target.value as DocumentFormState["locationVariant"],
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                      >
                        <option value="semua_paket">Paket Lengkap (4 Lembar)</option>
                        <option value="ayahanda_desa">1. Ayahanda Desa</option>
                        <option value="warga_dan_persetujuan">
                          2. Warga Desa + Lembar Persetujuan
                        </option>
                        <option value="tuan_tanah">3. Tuan Tanah</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Nama Desa/Lokasi
                        </label>
                        <input
                          type="text"
                          value={form.villageName}
                          onChange={(e) => setForm({ ...form, villageName: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          Dusun / RW
                        </label>
                        <input
                          type="text"
                          value={form.hamletName}
                          onChange={(e) => setForm({ ...form, hamletName: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Hari / Tanggal Pelaksanaan
                    </label>
                    <input
                      type="text"
                      value={form.eventDateText}
                      onChange={(e) => setForm({ ...form, eventDateText: e.target.value })}
                      placeholder="Contoh: Sabtu-Minggu, 12-13 Desember 2026"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Tempat Pelaksanaan
                      </label>
                      <input
                        type="text"
                        value={form.eventLocation}
                        onChange={(e) => setForm({ ...form, eventLocation: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Pukul</label>
                      <input
                        type="text"
                        value={form.eventTime}
                        onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
                        placeholder="09.00 s.d Selesai WITA"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 3. Penerima Surat */}
          {(isBatchTemplate ||
            form.template === "undangan" ||
            form.template === "permohonan_dana" ||
            form.template === "undangan_pemateri" ||
            form.template === "sosialisasi_sekolah" ||
            form.template === "peminjaman_fasilitas") && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">
                3. Tujuan / Penerima Surat
              </h2>

              {!isBatchTemplate ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={form.singleRecipient}
                    onChange={(e) => setForm({ ...form, singleRecipient: e.target.value })}
                    placeholder="Ketik nama penerima atau pilih di bawah"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setForm({ ...form, singleRecipient: e.target.value });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                  >
                    <option value="">
                      -- Ambil cepat dari Database Pembina / Sekolah / Instansi --
                    </option>
                    {recipients.map((r) => (
                      <option key={r.id} value={r.name}>
                        [{r.category}] {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <div className="mb-2 flex flex-wrap gap-1">
                    {["Semua", "Pembina", "Sekolah", "Instansi"].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setRecipientFilter(cat)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                          recipientFilter === cat
                            ? "bg-emerald-700 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      Terpilih: {form.selectedRecipientIds.length} orang/instansi
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={selectFilteredRecipients}
                        className="font-medium text-emerald-700 hover:underline"
                      >
                        Pilih Kategori Ini
                      </button>
                      <button
                        type="button"
                        onClick={clearAllRecipients}
                        className="text-slate-500 hover:underline"
                      >
                        Kosongkan
                      </button>
                    </div>
                  </div>
                  <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                    {filteredRecipients.map((r) => {
                      const checked = form.selectedRecipientIds.includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleRecipient(r.id)}
                          className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs transition ${
                            checked ? "bg-emerald-50 text-emerald-900" : "hover:bg-slate-50"
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                          ) : (
                            <Square className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          )}
                          <span className="truncate font-medium">{r.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Opsi Khusus Absensi */}
          {form.template === "absensi" && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">2. Pengaturan Absensi</h2>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Mode</label>
                    <select
                      value={form.attendanceMode}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          attendanceMode: e.target.value as DocumentFormState["attendanceMode"],
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                    >
                      <option value="daftar">Daftar Hadir</option>
                      <option value="umum">Absensi Umum</option>
                      <option value="per_materi">Absensi Per Materi</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Jumlah Baris (maks 26)
                    </label>
                    <input
                      type="number"
                      min={5}
                      max={26}
                      value={form.attendanceRows}
                      onChange={(e) =>
                        setForm({ ...form, attendanceRows: Math.min(26, Number(e.target.value) || 20) })
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </div>
                {form.attendanceMode === "per_materi" && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Materi</label>
                      <input
                        type="text"
                        value={form.attendanceTopic}
                        onChange={(e) => setForm({ ...form, attendanceTopic: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Pemateri
                      </label>
                      <input
                        type="text"
                        value={form.attendanceSpeaker}
                        onChange={(e) => setForm({ ...form, attendanceSpeaker: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                  </>
                )}
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Label Tanggal (opsional)
                  </label>
                  <input
                    type="text"
                    value={form.attendanceDateLabel}
                    onChange={(e) => setForm({ ...form, attendanceDateLabel: e.target.value })}
                    placeholder="Kosongkan jika ingin diisi tulis tangan"
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
            </section>
          )}

          {/* Opsi Khusus Formulir / Izin / Pernyataan */}
          {["formulir_pendaftaran", "izin_orang_tua", "surat_pernyataan"].includes(
            form.template
          ) && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">
                2. Kota, Bulan &amp; Tahun
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.letterCity}
                  onChange={(e) => setForm({ ...form, letterCity: e.target.value })}
                  placeholder="Gorontalo"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  value={form.monthYearLabel}
                  onChange={(e) => setForm({ ...form, monthYearLabel: e.target.value })}
                  placeholder="Contoh: Agustus 2026"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </section>
          )}

          {/* Opsi Khusus SOP */}
          {form.template === "sop_kegiatan" && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">2. Edit Poin SOP</h2>
              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">SOP Panitia</span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, sopPanitia: [...form.sopPanitia, ""] })}
                      className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Tambah
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {form.sopPanitia.map((item, idx) => (
                      <div key={idx} className="flex gap-1">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const next = [...form.sopPanitia];
                            next[idx] = e.target.value;
                            setForm({ ...form, sopPanitia: next });
                          }}
                          className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              sopPanitia: form.sopPanitia.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-1 text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">SOP Peserta</span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, sopPeserta: [...form.sopPeserta, ""] })}
                      className="inline-flex items-center gap-1 text-xs text-emerald-700 hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Tambah
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {form.sopPeserta.map((item, idx) => (
                      <div key={idx} className="flex gap-1">
                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const next = [...form.sopPeserta];
                            next[idx] = e.target.value;
                            setForm({ ...form, sopPeserta: next });
                          }}
                          className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              sopPeserta: form.sopPeserta.filter((_, i) => i !== idx),
                            })
                          }
                          className="p-1 text-rose-500 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4. Penandatangan */}
          {needsNumbering && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-900">4. Penandatangan</h2>
              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ketua Panitia
                  </label>
                  <input
                    type="text"
                    value={form.ketuaPanitia}
                    onChange={(e) => setForm({ ...form, ketuaPanitia: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Sekretaris Panitia
                  </label>
                  <input
                    type="text"
                    value={form.sekretarisPanitia}
                    onChange={(e) => setForm({ ...form, sekretarisPanitia: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Ketua Umum {org.org_short}
                  </label>
                  <input
                    type="text"
                    value={form.ketuaUmum}
                    onChange={(e) => setForm({ ...form, ketuaUmum: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
            </section>
          )}
        </aside>

        {/* PANEL KANAN: ACTION BAR + LIVE PREVIEW */}
        <div
          className={`lg:col-span-7 xl:col-span-8 ${
            mobileView === "editor" ? "hidden lg:block print:block" : "block"
          }`}
        >
          <div className="no-print sticky top-2 z-20 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white/95 px-3 py-2.5 shadow-sm backdrop-blur sm:px-4">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <span>
                <strong className="text-slate-900">{pageCountEstimate} hal</strong> •{" "}
                <strong className="text-slate-900">{form.paperSize}</strong>
              </span>
              <div className="ml-1 flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                {(["fit", "75", "100"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setZoomMode(m)}
                    className={`rounded px-1.5 py-0.5 font-medium ${
                      zoomMode === m ? "bg-white text-emerald-800 shadow-sm" : "text-slate-500"
                    }`}
                  >
                    {m === "fit" ? "Fit" : `${m}%`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {needsNumbering && (
                <button
                  type="button"
                  onClick={handleSaveArchive}
                  disabled={archiving}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 sm:px-3 sm:py-2"
                >
                  {archiving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Archive className="h-3.5 w-3.5 text-amber-600" />
                  )}
                  Arsip
                </button>
              )}

              <button
                type="button"
                onClick={handleExportDocx}
                disabled={exporting}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60 sm:px-3 sm:py-2"
              >
                {exporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                .DOCX
              </button>

              <button
                type="button"
                onClick={handlePrintPdf}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 sm:px-4 sm:py-2"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF / Print
              </button>
            </div>
          </div>

          {/* AREA DOKUMEN AUTO-SCALE RESPONSIF */}
          <div
            ref={previewContainerRef}
            className="overflow-x-auto rounded-xl bg-slate-200/70 p-3 sm:p-5 print:overflow-visible print:bg-white print:p-0"
          >
            <div
              className="print-reset-scale mx-auto origin-top-left"
              style={{
                transform: `scale(${appliedScale})`,
                width:
                  appliedScale < 1
                    ? `${Math.round((form.template === "amplop_batch" ? 832 : 794) * appliedScale)}px`
                    : "auto",
              }}
            >
              <DocumentPreview org={org} form={form} recipients={recipients} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

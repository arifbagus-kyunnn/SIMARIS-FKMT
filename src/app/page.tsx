"use client";

import React, { useEffect, useState } from "react";
import {
  Archive,
  Database,
  FileBarChart2,
  FilePlus2,
  HardDrive,
  Inbox,
  Settings,
} from "lucide-react";
import {
  Activity,
  DocumentFormState,
  IncomingLetter,
  LetterArchive,
  OrganizationSettings,
  Recipient,
} from "@/types/simaris";
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_FACILITY_ITEMS,
  DEFAULT_ORG,
  DEFAULT_RECIPIENTS,
  DEFAULT_SOCIALIZATION_SCHEDULE,
  DEFAULT_SOP_PANITIA,
  DEFAULT_SOP_PESERTA,
} from "@/data/defaults";
import { db, isSupabaseConfigured } from "@/lib/supabase";
import { formatIndonesianMonthYear } from "@/lib/numbering";
import { GeneratorWorkspace } from "@/components/GeneratorWorkspace";
import { IncomingPanel } from "@/components/IncomingPanel";
import { ArchivePanel } from "@/components/ArchivePanel";
import { ReportPanel } from "@/components/ReportPanel";
import { MasterDataPanel } from "@/components/MasterDataPanel";

type ActiveTab = "generator" | "incoming" | "archive" | "report" | "master";

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function SimarisHomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("generator");
  const [org, setOrg] = useState<OrganizationSettings>(DEFAULT_ORG);
  const [activities, setActivities] = useState<Activity[]>(DEFAULT_ACTIVITIES);
  const [recipients, setRecipients] = useState<Recipient[]>(DEFAULT_RECIPIENTS);
  const [archives, setArchives] = useState<LetterArchive[]>([]);
  const [incoming, setIncoming] = useState<IncomingLetter[]>([]);
  const [loading, setLoading] = useState(true);

  const todayIso = getTodayIso();

  const [form, setForm] = useState<DocumentFormState>({
    template: "batch_undangan_dana",
    paperSize: "A4",
    headerMode: "panitia",
    headerYear: "",
    activityCode: "LDK",
    activityName: "LATIHAN DASAR KEPEMIMPINAN (LDK)",
    theme: "BERSATU DALAM KEKELUARGAAN, TANGGUH DALAM KEPEMIMPINAN",
    period: DEFAULT_ORG.period,

    startNumber: 341,
    letterClass: "A",
    attachment: "-",
    letterCity: "Gorontalo",
    letterDateIso: todayIso,

    eventDateText: "Sabtu-Minggu, 12-13 Desember 2026",
    eventLocation: "Kontrakan Saudara Firkan",
    eventTime: "09.00 s.d Selesai WITA",

    singleRecipient: "Aini Khofifah, S.Pd",
    selectedRecipientIds: DEFAULT_RECIPIENTS.slice(0, 3).map((r) => r.id),
    includeEnvelopes: false,

    materialTitle: "Wawasan Kebangsaan Dan Ideologi",

    includeSocializationAttachment: true,
    socializationSchedule: DEFAULT_SOCIALIZATION_SCHEDULE,

    includeFacilityAttachment: true,
    facilityItems: DEFAULT_FACILITY_ITEMS,

    locationVariant: "semua_paket",
    villageName: "Desa Bonuo",
    hamletName: "Dusun II",
    consentRows: 10,

    attendanceMode: "umum",
    attendanceSpeaker: "",
    attendanceTopic: "",
    attendanceDateLabel: "",
    attendanceRows: 20,

    monthYearLabel: formatIndonesianMonthYear(todayIso),

    sopPanitia: DEFAULT_SOP_PANITIA,
    sopPeserta: DEFAULT_SOP_PESERTA,

    ketuaPanitia: "Dhea Ananda",
    sekretarisPanitia: "Della Julita",
    ketuaUmum: DEFAULT_ORG.ketua_umum,
  });

  useEffect(() => {
    let mounted = true;
    async function loadAll() {
      try {
        const [orgData, actData, recData, arcData, incData] = await Promise.all([
          db.getOrg(),
          db.getActivities(),
          db.getRecipients(),
          db.getArchives(),
          db.getIncomingLetters(),
        ]);
        if (!mounted) return;
        setOrg(orgData);
        setActivities(actData);
        setRecipients(recData);
        setArchives(arcData);
        setIncoming(incData);

        const maxSeq = arcData.reduce((m, item) => Math.max(m, item.sequence_number), 0);
        setForm((prev) => ({
          ...prev,
          ketuaUmum: orgData.ketua_umum,
          period: orgData.period,
          startNumber: maxSeq > 0 ? maxSeq + 1 : prev.startNumber,
          selectedRecipientIds: recData.slice(0, 3).map((r) => r.id),
        }));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadAll();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSaveOrg = async (nextOrg: OrganizationSettings) => {
    const saved = await db.saveOrg(nextOrg);
    setOrg(saved);
    setForm((prev) => ({
      ...prev,
      ketuaUmum: saved.ketua_umum,
      period: saved.period,
    }));
  };

  const handleAddActivity = async (act: Omit<Activity, "id">) => {
    const next = await db.upsertActivity(act);
    setActivities(next);
  };

  const handleDeleteActivity = async (id: string) => {
    const next = await db.deleteActivity(id);
    setActivities(next);
  };

  const handleAddRecipient = async (rec: Omit<Recipient, "id">) => {
    const next = await db.addRecipient(rec);
    setRecipients(next);
  };

  const handleDeleteRecipient = async (id: string) => {
    const next = await db.deleteRecipient(id);
    setRecipients(next);
    setForm((prev) => ({
      ...prev,
      selectedRecipientIds: prev.selectedRecipientIds.filter((rid) => rid !== id),
    }));
  };

  const handleArchiveCreated = async (
    entries: Omit<LetterArchive, "id" | "created_at">[]
  ) => {
    const next = await db.addArchives(entries);
    setArchives(next);
  };

  const handleDeleteArchive = async (id: string) => {
    const next = await db.deleteArchive(id);
    setArchives(next);
  };

  const handleAddIncoming = async (
    entry: Omit<IncomingLetter, "id" | "created_at">
  ) => {
    const next = await db.addIncomingLetter(entry);
    setIncoming(next);
  };

  const handleDeleteIncoming = async (id: string) => {
    const next = await db.deleteIncomingLetter(id);
    setIncoming(next);
  };

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: "generator", label: "Buat Surat", icon: <FilePlus2 className="h-3.5 w-3.5" /> },
    {
      id: "incoming",
      label: `Surat Masuk (${incoming.length})`,
      icon: <Inbox className="h-3.5 w-3.5" />,
    },
    {
      id: "archive",
      label: `Surat Keluar (${archives.length})`,
      icon: <Archive className="h-3.5 w-3.5" />,
    },
    { id: "report", label: "Laporan LPJ", icon: <FileBarChart2 className="h-3.5 w-3.5" /> },
    { id: "master", label: "Data Master", icon: <Settings className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      {/* TOPBAR RESPONSIF */}
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1600px] px-3 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-fkmt.jpeg"
                alt="Logo FKMT-G"
                className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-contain p-0.5 sm:h-10 sm:w-10"
              />
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
                  SIMARIS <span className="text-emerald-700">{org.org_short}</span>
                </h1>
                <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                  Sistem Manajemen Sekretaris • {org.org_name}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                isSupabaseConfigured
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                  : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
              }`}
            >
              {isSupabaseConfigured ? (
                <>
                  <Database className="h-3 w-3" />
                  <span className="hidden sm:inline">Supabase Cloud</span>
                  <span className="sm:hidden">Cloud</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3 w-3" />
                  <span className="hidden sm:inline">Mode Lokal</span>
                  <span className="sm:hidden">Lokal</span>
                </>
              )}
            </span>
          </div>

          {/* Navigasi Tab Horizontal Scrollable di HP */}
          <nav className="mt-3 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1">
            {navItems.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="mx-auto max-w-[1600px] px-3 py-4 sm:px-6 sm:py-5 print:max-w-none print:p-0">
        {loading ? (
          <div className="no-print py-20 text-center text-sm text-slate-500">
            Memuat data SIMARIS FKMT-G...
          </div>
        ) : (
          <>
            {activeTab === "generator" && (
              <GeneratorWorkspace
                org={org}
                activities={activities}
                recipients={recipients}
                form={form}
                setForm={setForm}
                onArchiveCreated={handleArchiveCreated}
              />
            )}

            {activeTab === "incoming" && (
              <IncomingPanel
                incoming={incoming}
                orgShort={org.org_short}
                onAddIncoming={handleAddIncoming}
                onDeleteIncoming={handleDeleteIncoming}
              />
            )}

            {activeTab === "archive" && (
              <ArchivePanel archives={archives} onDeleteArchive={handleDeleteArchive} />
            )}

            {activeTab === "report" && (
              <ReportPanel org={org} incoming={incoming} outgoing={archives} />
            )}

            {activeTab === "master" && (
              <MasterDataPanel
                org={org}
                activities={activities}
                recipients={recipients}
                onSaveOrg={handleSaveOrg}
                onAddActivity={handleAddActivity}
                onDeleteActivity={handleDeleteActivity}
                onAddRecipient={handleAddRecipient}
                onDeleteRecipient={handleDeleteRecipient}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

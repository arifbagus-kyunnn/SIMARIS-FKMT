"use client";

import React, { useState } from "react";
import { Building2, CalendarDays, Plus, Save, Trash2, Users } from "lucide-react";
import { Activity, OrganizationSettings, Recipient } from "@/types/simaris";

interface MasterDataPanelProps {
  org: OrganizationSettings;
  activities: Activity[];
  recipients: Recipient[];
  onSaveOrg: (org: OrganizationSettings) => Promise<void>;
  onAddActivity: (act: Omit<Activity, "id">) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
  onAddRecipient: (rec: Omit<Recipient, "id">) => Promise<void>;
  onDeleteRecipient: (id: string) => Promise<void>;
}

export function MasterDataPanel({
  org,
  activities,
  recipients,
  onSaveOrg,
  onAddActivity,
  onDeleteActivity,
  onAddRecipient,
  onDeleteRecipient,
}: MasterDataPanelProps) {
  const [orgDraft, setOrgDraft] = useState<OrganizationSettings>(org);
  const [savedOrgMsg, setSavedOrgMsg] = useState(false);

  const [newRecName, setNewRecName] = useState("");
  const [newRecCategory, setNewRecCategory] = useState<Recipient["category"]>("Pembina");

  const [newAct, setNewAct] = useState<Omit<Activity, "id">>({
    bidang: "Pengembangan Organisasi",
    name: "",
    code: "",
    frequency: "Tahunan",
    default_theme: "",
    default_location: "Gorontalo",
    ketua_panitia: "",
    sekretaris_panitia: "",
  });

  const handleOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveOrg(orgDraft);
    setSavedOrgMsg(true);
    setTimeout(() => setSavedOrgMsg(false), 2500);
  };

  const handleRecSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecName.trim()) return;
    await onAddRecipient({ name: newRecName.trim(), category: newRecCategory });
    setNewRecName("");
  };

  const handleActSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAct.name.trim() || !newAct.code.trim()) return;
    await onAddActivity({
      ...newAct,
      code: newAct.code.trim().toUpperCase(),
      name: newAct.name.trim(),
    });
    setNewAct({
      bidang: "Pengembangan Organisasi",
      name: "",
      code: "",
      frequency: "Tahunan",
      default_theme: "",
      default_location: "Gorontalo",
      ketua_panitia: "",
      sekretaris_panitia: "",
    });
  };

  return (
    <div className="space-y-6">
      {/* Profil Organisasi */}
      <form
        onSubmit={handleOrgSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Building2 className="h-4 w-4 text-emerald-700" />
            Profil Organisasi &amp; Kop Surat
          </h2>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Save className="h-3.5 w-3.5" />
            {savedOrgMsg ? "Tersimpan!" : "Simpan Profil"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Nama Organisasi</label>
            <input
              type="text"
              value={orgDraft.org_name}
              onChange={(e) => setOrgDraft({ ...orgDraft, org_name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Kota / Wilayah</label>
              <input
                type="text"
                value={orgDraft.org_city}
                onChange={(e) => setOrgDraft({ ...orgDraft, org_city: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Singkatan</label>
              <input
                type="text"
                value={orgDraft.org_short}
                onChange={(e) => setOrgDraft({ ...orgDraft, org_short: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Alamat Sekretariat
            </label>
            <input
              type="text"
              value={orgDraft.secretariat_address}
              onChange={(e) => setOrgDraft({ ...orgDraft, secretariat_address: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">No. Telp Sekretariat</label>
            <input
              type="text"
              value={orgDraft.phone}
              onChange={(e) => setOrgDraft({ ...orgDraft, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Periode</label>
            <input
              type="text"
              value={orgDraft.period}
              onChange={(e) => setOrgDraft({ ...orgDraft, period: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Ketua Umum</label>
            <input
              type="text"
              value={orgDraft.ketua_umum}
              onChange={(e) => setOrgDraft({ ...orgDraft, ketua_umum: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Sekretaris Umum</label>
            <input
              type="text"
              value={orgDraft.sekretaris_umum}
              onChange={(e) => setOrgDraft({ ...orgDraft, sekretaris_umum: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Daftar Pembina, Sekolah & Instansi */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <Users className="h-4 w-4 text-emerald-700" />
            Database Pembina, Sekolah &amp; Instansi ({recipients.length})
          </h2>

          <form onSubmit={handleRecSubmit} className="mb-4 flex gap-2">
            <input
              type="text"
              value={newRecName}
              onChange={(e) => setNewRecName(e.target.value)}
              placeholder="Nama penerima / Kepala Sekolah / Instansi"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={newRecCategory}
              onChange={(e) => setNewRecCategory(e.target.value as Recipient["category"])}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="Pembina">Pembina</option>
              <option value="Sekolah">Sekolah</option>
              <option value="Instansi">Instansi</option>
              <option value="Alumni">Alumni</option>
              <option value="Pemateri">Pemateri</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Plus className="h-3.5 w-3.5" /> Tambah
            </button>
          </form>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {recipients.map((r, i) => (
              <div key={r.id} className="flex items-center justify-between px-3 py-2 text-sm">
                <div>
                  <span className="mr-2 text-xs text-slate-400">{i + 1}.</span>
                  <span className="font-medium text-slate-800">{r.name}</span>
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                    {r.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteRecipient(r.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="Hapus penerima"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Daftar Program Kerja / Kegiatan */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
            <CalendarDays className="h-4 w-4 text-emerald-700" />
            Program Kerja / Kalender Kegiatan ({activities.length})
          </h2>

          <form onSubmit={handleActSubmit} className="mb-4 space-y-2 rounded-lg bg-slate-50 p-3">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newAct.code}
                onChange={(e) => setNewAct({ ...newAct, code: e.target.value })}
                placeholder="Kode (cth: PABA)"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={newAct.name}
                onChange={(e) => setNewAct({ ...newAct, name: e.target.value })}
                placeholder="Nama Kegiatan"
                className="col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newAct.bidang}
                onChange={(e) => setNewAct({ ...newAct, bidang: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="Pengembangan Organisasi">Pengembangan Organisasi</option>
                <option value="Penalaran, Keilmuan dan Keagamaan">
                  Penalaran, Keilmuan &amp; Keagamaan
                </option>
                <option value="Potensi Pengembangan Diri">Potensi Pengembangan Diri</option>
                <option value="INFOKOM">INFOKOM</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Kegiatan
              </button>
            </div>
          </form>

          <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {activities.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-3 py-2 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                      {a.code}
                    </span>
                    <span className="font-medium text-slate-800">{a.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {a.bidang} • {a.frequency}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteActivity(a.id)}
                  className="text-slate-400 hover:text-rose-600"
                  title="Hapus kegiatan"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_ORG,
  DEFAULT_RECIPIENTS,
} from "@/data/defaults";
import {
  Activity,
  IncomingLetter,
  LetterArchive,
  OrganizationSettings,
  Recipient,
} from "@/types/simaris";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("PROJECT-ID-KAMU")
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

const LS_KEYS = {
  org: "simaris_fkmt_org_v1",
  activities: "simaris_fkmt_activities_v1",
  recipients: "simaris_fkmt_recipients_v1",
  archives: "simaris_fkmt_archives_v1",
  incoming: "simaris_fkmt_incoming_v1",
};

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export const db = {
  async getOrg(): Promise<OrganizationSettings> {
    if (supabase) {
      const { data, error } = await supabase
        .from("organization_settings")
        .select("*")
        .eq("id", "default")
        .single();
      if (!error && data) return data as OrganizationSettings;
    }
    return readLocal<OrganizationSettings>(LS_KEYS.org, DEFAULT_ORG);
  },

  async saveOrg(org: OrganizationSettings): Promise<OrganizationSettings> {
    if (supabase) {
      const { data, error } = await supabase
        .from("organization_settings")
        .upsert({ ...org, id: "default", updated_at: new Date().toISOString() })
        .select()
        .single();
      if (!error && data) return data as OrganizationSettings;
    }
    writeLocal(LS_KEYS.org, org);
    return org;
  },

  async getActivities(): Promise<Activity[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("activities")
        .select("*")
        .order("bidang", { ascending: true })
        .order("name", { ascending: true });
      if (!error && data && data.length > 0) return data as Activity[];
    }
    return readLocal<Activity[]>(LS_KEYS.activities, DEFAULT_ACTIVITIES);
  },

  async upsertActivity(act: Omit<Activity, "id"> & { id?: string }): Promise<Activity[]> {
    if (supabase) {
      const payload =
        act.id && !act.id.startsWith("act-")
          ? act
          : {
              bidang: act.bidang,
              name: act.name,
              code: act.code.toUpperCase(),
              frequency: act.frequency,
              default_theme: act.default_theme,
              default_location: act.default_location,
              ketua_panitia: act.ketua_panitia,
              sekretaris_panitia: act.sekretaris_panitia,
            };
      await supabase.from("activities").upsert(payload, { onConflict: "code" });
      return this.getActivities();
    }
    const list = readLocal<Activity[]>(LS_KEYS.activities, DEFAULT_ACTIVITIES);
    const existsIdx = list.findIndex(
      (a) => a.id === act.id || a.code.toUpperCase() === act.code.toUpperCase()
    );
    const nextItem: Activity = {
      ...act,
      id: act.id || `act-${Date.now()}`,
      code: act.code.toUpperCase(),
    };
    if (existsIdx >= 0) {
      list[existsIdx] = nextItem;
    } else {
      list.push(nextItem);
    }
    writeLocal(LS_KEYS.activities, list);
    return list;
  },

  async deleteActivity(id: string): Promise<Activity[]> {
    if (supabase) {
      await supabase.from("activities").delete().eq("id", id);
      return this.getActivities();
    }
    const list = readLocal<Activity[]>(LS_KEYS.activities, DEFAULT_ACTIVITIES).filter(
      (a) => a.id !== id
    );
    writeLocal(LS_KEYS.activities, list);
    return list;
  },

  async getRecipients(): Promise<Recipient[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("recipients")
        .select("*")
        .order("name", { ascending: true });
      if (!error && data && data.length > 0) return data as Recipient[];
    }
    return readLocal<Recipient[]>(LS_KEYS.recipients, DEFAULT_RECIPIENTS);
  },

  async addRecipient(rec: Omit<Recipient, "id">): Promise<Recipient[]> {
    if (supabase) {
      await supabase.from("recipients").insert(rec);
      return this.getRecipients();
    }
    const list = readLocal<Recipient[]>(LS_KEYS.recipients, DEFAULT_RECIPIENTS);
    list.push({ ...rec, id: `rec-${Date.now()}` });
    writeLocal(LS_KEYS.recipients, list);
    return list;
  },

  async deleteRecipient(id: string): Promise<Recipient[]> {
    if (supabase) {
      await supabase.from("recipients").delete().eq("id", id);
      return this.getRecipients();
    }
    const list = readLocal<Recipient[]>(LS_KEYS.recipients, DEFAULT_RECIPIENTS).filter(
      (r) => r.id !== id
    );
    writeLocal(LS_KEYS.recipients, list);
    return list;
  },

  async getArchives(): Promise<LetterArchive[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("letter_archives")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);
      if (!error && data) return data as LetterArchive[];
    }
    return readLocal<LetterArchive[]>(LS_KEYS.archives, []);
  },

  async addArchives(
    entries: Omit<LetterArchive, "id" | "created_at">[]
  ): Promise<LetterArchive[]> {
    if (entries.length === 0) return this.getArchives();
    if (supabase) {
      const { error } = await supabase.from("letter_archives").insert(entries);
      if (error) {
        console.error("Supabase insert letter_archives error:", error);
      }
      return this.getArchives();
    }
    const list = readLocal<LetterArchive[]>(LS_KEYS.archives, []);
    const now = new Date().toISOString();
    const created: LetterArchive[] = entries.map((e, i) => ({
      ...e,
      id: `arc-${Date.now()}-${i}`,
      created_at: now,
    }));
    const merged = [...created.reverse(), ...list];
    writeLocal(LS_KEYS.archives, merged);
    return merged;
  },

  async deleteArchive(id: string): Promise<LetterArchive[]> {
    if (supabase) {
      await supabase.from("letter_archives").delete().eq("id", id);
      return this.getArchives();
    }
    const list = readLocal<LetterArchive[]>(LS_KEYS.archives, []).filter(
      (a) => a.id !== id
    );
    writeLocal(LS_KEYS.archives, list);
    return list;
  },

  // === SURAT MASUK ===
  async getIncomingLetters(): Promise<IncomingLetter[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from("incoming_letters")
        .select("*")
        .order("received_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(500);
      if (!error && data) return data as IncomingLetter[];
    }
    return readLocal<IncomingLetter[]>(LS_KEYS.incoming, []);
  },

  async addIncomingLetter(
    entry: Omit<IncomingLetter, "id" | "created_at">
  ): Promise<IncomingLetter[]> {
    if (supabase) {
      const { error } = await supabase.from("incoming_letters").insert(entry);
      if (error) {
        console.error("Supabase insert incoming_letters error:", error);
      }
      return this.getIncomingLetters();
    }
    const list = readLocal<IncomingLetter[]>(LS_KEYS.incoming, []);
    const next: IncomingLetter = {
      ...entry,
      id: `inc-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    const merged = [next, ...list];
    writeLocal(LS_KEYS.incoming, merged);
    return merged;
  },

  async deleteIncomingLetter(id: string): Promise<IncomingLetter[]> {
    if (supabase) {
      await supabase.from("incoming_letters").delete().eq("id", id);
      return this.getIncomingLetters();
    }
    const list = readLocal<IncomingLetter[]>(LS_KEYS.incoming, []).filter(
      (item) => item.id !== id
    );
    writeLocal(LS_KEYS.incoming, list);
    return list;
  },
};

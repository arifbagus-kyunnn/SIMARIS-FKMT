export type TemplateType =
  | "undangan"
  | "permohonan_dana"
  | "batch_undangan_dana"
  | "undangan_pemateri"
  | "sosialisasi_sekolah"
  | "peminjaman_fasilitas"
  | "peminjaman_lokasi"
  | "amplop_batch"
  | "absensi"
  | "formulir_pendaftaran"
  | "izin_orang_tua"
  | "surat_pernyataan"
  | "sop_kegiatan";

export type PaperSize = "A4" | "F4" | "AMPLOP";

export type LocationVariant = "ayahanda_desa" | "warga_dan_persetujuan" | "tuan_tanah" | "semua_paket";

export type AttendanceMode = "daftar" | "umum" | "per_materi";

export type IncomingCategory =
  | "Undangan"
  | "Permohonan"
  | "Pemberitahuan"
  | "SK / Mandat"
  | "Lainnya";

export interface SocializationScheduleRow {
  dateLabel: string;
  schools: string;
}

export interface FacilityItemRow {
  name: string;
  quantity: string;
}

export interface OrganizationSettings {
  id: string;
  org_name: string;
  org_city: string;
  org_short: string;
  secretariat_address: string;
  phone: string;
  period: string;
  ketua_umum: string;
  sekretaris_umum: string;
}

export interface Activity {
  id: string;
  bidang: string;
  name: string;
  code: string;
  frequency: "Tahunan" | "Bulanan" | "Mingguan";
  default_theme: string;
  default_location: string;
  ketua_panitia: string;
  sekretaris_panitia: string;
}

export interface Recipient {
  id: string;
  name: string;
  category: "Pembina" | "Sekolah" | "Instansi" | "Alumni" | "Pemateri" | "Lainnya";
  institution?: string;
  phone?: string;
}

export interface LetterArchive {
  id: string;
  sequence_number: number;
  letter_code: string;
  full_number: string;
  template_type: TemplateType;
  activity_code: string;
  activity_name: string;
  subject: string;
  recipient_name: string;
  letter_date: string;
  created_at: string;
}

export interface IncomingLetter {
  id: string;
  agenda_number: string;
  letter_number: string;
  received_date: string;
  letter_date: string;
  sender: string;
  subject: string;
  category: IncomingCategory;
  disposition: string;
  notes: string;
  created_at: string;
}

export interface DocumentFormState {
  template: TemplateType;
  paperSize: PaperSize;
  headerMode: "panitia" | "pengurus" | "peserta";
  headerYear: string;
  activityCode: string;
  activityName: string;
  theme: string;
  period: string;

  startNumber: number;
  letterClass: "A" | "B";
  attachment: string;
  letterCity: string;
  letterDateIso: string;

  eventDateText: string;
  eventLocation: string;
  eventTime: string;

  singleRecipient: string;
  selectedRecipientIds: string[];
  includeEnvelopes: boolean;

  materialTitle: string;

  includeSocializationAttachment: boolean;
  socializationSchedule: SocializationScheduleRow[];

  includeFacilityAttachment: boolean;
  facilityItems: FacilityItemRow[];

  locationVariant: LocationVariant;
  villageName: string;
  hamletName: string;
  consentRows: number;

  attendanceMode: AttendanceMode;
  attendanceSpeaker: string;
  attendanceTopic: string;
  attendanceDateLabel: string;
  attendanceRows: number;

  monthYearLabel: string;

  sopPanitia: string[];
  sopPeserta: string[];

  ketuaPanitia: string;
  sekretarisPanitia: string;
  ketuaUmum: string;
}

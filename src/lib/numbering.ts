const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

const ID_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function getRomanMonth(isoDate: string): string {
  const parts = isoDate.split("-");
  const monthIdx = Number(parts[1]) - 1;
  if (monthIdx >= 0 && monthIdx < 12) return ROMAN_MONTHS[monthIdx];
  return ROMAN_MONTHS[new Date().getMonth()];
}

export function getYearFromIso(isoDate: string): string {
  const parts = isoDate.split("-");
  return parts[0] || String(new Date().getFullYear());
}

export function formatIndonesianDate(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (Number.isNaN(day) || monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${day} ${ID_MONTHS[monthIdx]} ${year}`;
}

export function formatIndonesianMonthYear(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length < 2) return isoDate;
  const year = parts[0];
  const monthIdx = Number(parts[1]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return isoDate;
  return `${ID_MONTHS[monthIdx]} ${year}`;
}

export function padLetterNumber(num: number): string {
  if (num < 10) return `0${num}`;
  return String(num);
}

export function buildLetterNumber(params: {
  sequenceNumber: number;
  letterClass: "A" | "B";
  activityCode: string;
  orgShort: string;
  isoDate: string;
  isCommittee?: boolean;
}): string {
  const seq = padLetterNumber(params.sequenceNumber);
  const roman = getRomanMonth(params.isoDate);
  const year = getYearFromIso(params.isoDate);
  const prefix = params.isCommittee === false ? "" : `PP-${params.activityCode.toUpperCase()}/`;
  return `${seq}/${params.letterClass}/${prefix}${params.orgShort}/${roman}/${year}`;
}

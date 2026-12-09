import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  Packer,
  PageOrientation,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  VerticalAlign,
  WidthType,
  convertMillimetersToTwip,
} from "docx";
import { saveAs } from "file-saver";
import { IncomingLetter, LetterArchive, OrganizationSettings } from "@/types/simaris";
import { formatIndonesianDate } from "@/lib/numbering";

const FONT = "Times New Roman";

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
};

const THIN_BORDER = {
  top: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  left: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
  right: { style: BorderStyle.SINGLE, size: 6, color: "000000" },
};

function p(
  text: string,
  opts?: {
    bold?: boolean;
    italics?: boolean;
    underline?: boolean;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    size?: number;
    spaceAfter?: number;
    spaceBefore?: number;
  }
) {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.LEFT,
    spacing: { before: opts?.spaceBefore ?? 0, after: opts?.spaceAfter ?? 60 },
    children: [
      new TextRun({
        text,
        font: FONT,
        size: opts?.size ?? 22,
        bold: opts?.bold,
        italics: opts?.italics,
        underline: opts?.underline ? { type: UnderlineType.SINGLE } : undefined,
      }),
    ],
  });
}

async function loadLogo(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch("/logo-fkmt.jpeg");
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

export async function exportReportToDocx(params: {
  org: OrganizationSettings;
  incoming: IncomingLetter[];
  outgoing: LetterArchive[];
  periodLabel: string;
  reportDateIso: string;
}) {
  const { org, incoming, outgoing, periodLabel, reportDateIso } = params;
  const logoBuffer = await loadLogo();

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 15, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: logoBuffer
              ? [
                  new Paragraph({
                    alignment: AlignmentType.CENTER,
                    children: [
                      new ImageRun({
                        data: logoBuffer,
                        transformation: { width: 65, height: 65 },
                      }),
                    ],
                  }),
                ]
              : [p("")],
          }),
          new TableCell({
            width: { size: 85, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            verticalAlign: VerticalAlign.CENTER,
            children: [
              p(org.org_name.toUpperCase(), { bold: true, align: AlignmentType.CENTER, size: 24, spaceAfter: 20 }),
              p(org.org_city.toUpperCase(), { bold: true, align: AlignmentType.CENTER, size: 24, spaceAfter: 20 }),
              p(`Sekretariat: ${org.secretariat_address} No. Telp. ${org.phone}`, {
                italics: true,
                align: AlignmentType.CENTER,
                size: 18,
                spaceAfter: 20,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const divider = new Paragraph({
    spacing: { before: 40, after: 180 },
    border: { bottom: { style: BorderStyle.DOUBLE, size: 18, color: "000000" } },
    children: [],
  });

  // Tabel Surat Masuk
  const incomingRows = [
    new TableRow({
      tableHeader: true,
      children: ["No", "No. Agenda", "No. Surat", "Tgl Terima", "Pengirim", "Perihal", "Disposisi"].map(
        (h, i) => {
          const widths = [6, 14, 17, 11, 18, 20, 14];
          return new TableCell({
            width: { size: widths[i], type: WidthType.PERCENTAGE },
            borders: THIN_BORDER,
            children: [p(h, { bold: true, align: AlignmentType.CENTER, size: 18, spaceAfter: 40, spaceBefore: 40 })],
          });
        }
      ),
    }),
    ...(incoming.length === 0
      ? [
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 7,
                borders: THIN_BORDER,
                children: [p("Tidak ada data surat masuk pada periode ini.", { italics: true, align: AlignmentType.CENTER, size: 18 })],
              }),
            ],
          }),
        ]
      : incoming.map((item, idx) =>
          new TableRow({
            children: [
              `${idx + 1}`,
              item.agenda_number,
              item.letter_number,
              item.received_date,
              item.sender,
              item.subject,
              item.disposition || "-",
            ].map((val, colIdx) =>
              new TableCell({
                borders: THIN_BORDER,
                children: [
                  p(val, {
                    align: colIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                    size: 18,
                    spaceAfter: 30,
                    spaceBefore: 30,
                  }),
                ],
              })
            ),
          })
        )),
  ];

  // Tabel Surat Keluar
  const outgoingRows = [
    new TableRow({
      tableHeader: true,
      children: ["No", "Nomor Surat", "Tanggal", "Kegiatan", "Perihal", "Penerima"].map((h, i) => {
        const widths = [6, 24, 12, 14, 18, 26];
        return new TableCell({
          width: { size: widths[i], type: WidthType.PERCENTAGE },
          borders: THIN_BORDER,
          children: [p(h, { bold: true, align: AlignmentType.CENTER, size: 18, spaceAfter: 40, spaceBefore: 40 })],
        });
      }),
    }),
    ...(outgoing.length === 0
      ? [
          new TableRow({
            children: [
              new TableCell({
                columnSpan: 6,
                borders: THIN_BORDER,
                children: [p("Tidak ada data surat keluar pada periode ini.", { italics: true, align: AlignmentType.CENTER, size: 18 })],
              }),
            ],
          }),
        ]
      : outgoing.map((item, idx) =>
          new TableRow({
            children: [
              `${idx + 1}`,
              item.full_number,
              item.letter_date,
              item.activity_code,
              item.subject,
              item.recipient_name,
            ].map((val, colIdx) =>
              new TableCell({
                borders: THIN_BORDER,
                children: [
                  p(val, {
                    align: colIdx === 0 ? AlignmentType.CENTER : AlignmentType.LEFT,
                    size: 18,
                    spaceAfter: 30,
                    spaceBefore: 30,
                  }),
                ],
              })
            ),
          })
        )),
  ];

  const signTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              p("Mengetahui,", { align: AlignmentType.CENTER, spaceAfter: 20 }),
              p(`Ketua Umum ${org.org_short}`, { align: AlignmentType.CENTER, spaceAfter: 600 }),
              p(org.ketua_umum, { bold: true, underline: true, align: AlignmentType.CENTER }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [
              p(`Gorontalo, ${formatIndonesianDate(reportDateIso)}`, { align: AlignmentType.CENTER, spaceAfter: 20 }),
              p(`Sekretaris Umum ${org.org_short}`, { align: AlignmentType.CENTER, spaceAfter: 600 }),
              p(org.sekretaris_umum, { bold: true, underline: true, align: AlignmentType.CENTER }),
            ],
          }),
        ],
      }),
    ],
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: convertMillimetersToTwip(14),
              bottom: convertMillimetersToTwip(14),
              left: convertMillimetersToTwip(15),
              right: convertMillimetersToTwip(15),
            },
          },
        },
        children: [
          headerTable,
          divider,
          p("LAPORAN PERSURATAN KESEKRETARIATAN", { bold: true, align: AlignmentType.CENTER, size: 24, spaceAfter: 20 }),
          p(`PERIODE KEPENGURUSAN ${periodLabel.toUpperCase()}`, { bold: true, align: AlignmentType.CENTER, size: 22, spaceAfter: 160 }),
          p(`Ringkasan: Total Surat Masuk = ${incoming.length} surat | Total Surat Keluar = ${outgoing.length} surat | Total Keseluruhan = ${incoming.length + outgoing.length} surat.`, {
            size: 20,
            spaceAfter: 160,
          }),
          p("A. REKAPITULASI SURAT MASUK", { bold: true, size: 22, spaceAfter: 80 }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: incomingRows }),
          p("B. REKAPITULASI SURAT KELUAR", { bold: true, size: 22, spaceBefore: 240, spaceAfter: 80 }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: outgoingRows }),
          p("", { spaceBefore: 240, spaceAfter: 80 }),
          signTable,
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, `LPJ_Persuratan_${org.org_short}_${periodLabel.replace(/[^a-zA-Z0-9_-]/g, "_")}.docx`);
}

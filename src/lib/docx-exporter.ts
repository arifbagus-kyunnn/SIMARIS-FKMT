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
import {
  DocumentFormState,
  OrganizationSettings,
  Recipient,
} from "@/types/simaris";
import { buildLetterNumber, formatIndonesianDate } from "@/lib/numbering";

const FONT = "Times New Roman";
const SIZE_12 = 24;
const SIZE_11 = 22;
const SIZE_10 = 20;
const SIZE_9 = 18;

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

async function loadLogoBuffer(): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch("/logo-fkmt.jpeg");
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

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
    indentLeft?: number;
    firstLine?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.LEFT,
    spacing: {
      before: opts?.spaceBefore ?? 0,
      after: opts?.spaceAfter ?? 80,
      line: 276,
    },
    indent:
      opts?.indentLeft || opts?.firstLine
        ? {
            left: opts?.indentLeft,
            firstLine: opts?.firstLine,
          }
        : undefined,
    children: [
      new TextRun({
        text,
        font: FONT,
        size: opts?.size ?? SIZE_12,
        bold: opts?.bold,
        italics: opts?.italics,
        underline: opts?.underline ? { type: UnderlineType.SINGLE } : undefined,
      }),
    ],
  });
}

function buildKopSurat(
  org: OrganizationSettings,
  form: DocumentFormState,
  logoBuffer: ArrayBuffer | null,
  overrideMode?: "panitia" | "pengurus" | "peserta"
): (Paragraph | Table)[] {
  const mode = overrideMode ?? form.headerMode;
  const headerLines: Paragraph[] = [];

  if (mode === "panitia") {
    headerLines.push(
      p("PANITIA PELAKSANA", { bold: true, align: AlignmentType.CENTER, size: SIZE_12, spaceAfter: 20 }),
      p(form.activityName.toUpperCase(), {
        bold: true,
        align: AlignmentType.CENTER,
        size: SIZE_12,
        spaceAfter: 20,
      })
    );
  } else if (mode === "peserta") {
    headerLines.push(
      p("PESERTA PELAKSANA", { bold: true, align: AlignmentType.CENTER, size: SIZE_12, spaceAfter: 20 }),
      p(form.activityName.toUpperCase(), {
        bold: true,
        align: AlignmentType.CENTER,
        size: SIZE_12,
        spaceAfter: 20,
      })
    );
  }

  headerLines.push(
    p(org.org_name.toUpperCase(), {
      bold: true,
      align: AlignmentType.CENTER,
      size: SIZE_12,
      spaceAfter: 20,
    }),
    p(org.org_city.toUpperCase(), {
      bold: true,
      align: AlignmentType.CENTER,
      size: SIZE_12,
      spaceAfter: form.headerYear?.trim() ? 20 : 40,
    })
  );

  if (form.headerYear && form.headerYear.trim() !== "") {
    headerLines.push(
      p(form.headerYear.trim(), {
        bold: true,
        align: AlignmentType.CENTER,
        size: SIZE_12,
        spaceAfter: 40,
      })
    );
  }

  headerLines.push(
    p(`Sekretariat: ${org.secretariat_address} No. Telp. ${org.phone}`, {
      italics: true,
      align: AlignmentType.CENTER,
      size: SIZE_9,
      spaceAfter: 40,
    })
  );

  const logoCell = new TableCell({
    width: { size: 16, type: WidthType.PERCENTAGE },
    borders: NO_BORDER,
    verticalAlign: VerticalAlign.CENTER,
    children: logoBuffer
      ? [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new ImageRun({
                data: logoBuffer,
                transformation: { width: 70, height: 70 },
              }),
            ],
          }),
        ]
      : [p("")],
  });

  const textCell = new TableCell({
    width: { size: 84, type: WidthType.PERCENTAGE },
    borders: NO_BORDER,
    verticalAlign: VerticalAlign.CENTER,
    children: headerLines,
  });

  const headerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ children: [logoCell, textCell] })],
  });

  const divider = new Paragraph({
    spacing: { before: 40, after: 180 },
    border: {
      bottom: { style: BorderStyle.DOUBLE, size: 18, color: "000000" },
    },
    children: [],
  });

  return [headerTable, divider];
}

function buildMetaAndAddress(params: {
  letterNumber: string;
  attachment: string;
  subject: string;
  cityDate: string;
  recipientLabel: string;
  recipientPrefix?: string;
}): (Paragraph | Table)[] {
  const metaTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 14, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [p("No.", { spaceAfter: 40 })],
          }),
          new TableCell({
            width: { size: 54, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [p(`: ${params.letterNumber}`, { spaceAfter: 40 })],
          }),
          new TableCell({
            width: { size: 32, type: WidthType.PERCENTAGE },
            borders: NO_BORDER,
            children: [p(params.cityDate, { align: AlignmentType.RIGHT, spaceAfter: 40 })],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({ borders: NO_BORDER, children: [p("Lamp.", { spaceAfter: 40 })] }),
          new TableCell({ borders: NO_BORDER, children: [p(`: ${params.attachment || "-"}`, { spaceAfter: 40 })] }),
          new TableCell({ borders: NO_BORDER, children: [p("", { spaceAfter: 40 })] }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({ borders: NO_BORDER, children: [p("Hal.", { spaceAfter: 120 })] }),
          new TableCell({
            borders: NO_BORDER,
            children: [
              new Paragraph({
                spacing: { after: 120 },
                children: [
                  new TextRun({ text: ": ", font: FONT, size: SIZE_12 }),
                  new TextRun({ text: params.subject, font: FONT, size: SIZE_12, bold: true }),
                ],
              }),
            ],
          }),
          new TableCell({ borders: NO_BORDER, children: [p("", { spaceAfter: 120 })] }),
        ],
      }),
    ],
  });

  return [
    metaTable,
    p(params.recipientPrefix ?? "Yth.", { indentLeft: 720, spaceAfter: 40 }),
    p(params.recipientLabel, { bold: true, indentLeft: 720, spaceAfter: 40 }),
    p("di -", { indentLeft: 1080, spaceAfter: 40 }),
    p("Tempat", { underline: true, indentLeft: 1440, spaceAfter: 160 }),
  ];
}

function buildEventDetailTable(form: DocumentFormState): Table {
  const rows: [string, string][] = [
    ["Hari/Tanggal", form.eventDateText || "-"],
    ["Tempat", form.eventLocation || "-"],
    ["Pukul", form.eventTime || "-"],
  ];

  return new Table({
    width: { size: 90, type: WidthType.PERCENTAGE },
    indent: { size: 720, type: WidthType.DXA },
    rows: rows.map(
      ([label, val]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 28, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [p(label, { spaceAfter: 40 })],
            }),
            new TableCell({
              width: { size: 72, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [p(`: ${val}`, { spaceAfter: 40 })],
            }),
          ],
        })
    ),
  });
}

function buildSignatureBlock(
  org: OrganizationSettings,
  form: DocumentFormState,
  mode: "panitia_dan_ketum" | "ketum_dan_tuan_tanah" = "panitia_dan_ketum"
): (Paragraph | Table)[] {
  if (mode === "ketum_dan_tuan_tanah") {
    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                borders: NO_BORDER,
                children: [
                  p(`Ketua Umum ${org.org_short}`, { align: AlignmentType.CENTER, spaceAfter: 720 }),
                  p(form.ketuaUmum || org.ketua_umum, {
                    bold: true,
                    underline: true,
                    align: AlignmentType.CENTER,
                    spaceAfter: 0,
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                borders: NO_BORDER,
                children: [
                  p("Menyetujui,", { align: AlignmentType.CENTER, spaceAfter: 20 }),
                  p("Tuan Tanah", { align: AlignmentType.CENTER, spaceAfter: 600 }),
                  p("__________________________", { align: AlignmentType.CENTER, spaceAfter: 0 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ];
  }

  return [
    p("Panitia Pelaksana", { align: AlignmentType.CENTER, spaceBefore: 160, spaceAfter: 80 }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                p("Ketua Panitia", { align: AlignmentType.CENTER, spaceAfter: 640 }),
                p(form.ketuaPanitia || "____________________", {
                  bold: true,
                  underline: true,
                  align: AlignmentType.CENTER,
                  spaceAfter: 40,
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDER,
              children: [
                p("Sekretaris Panitia", { align: AlignmentType.CENTER, spaceAfter: 640 }),
                p(form.sekretarisPanitia || "____________________", {
                  bold: true,
                  underline: true,
                  align: AlignmentType.CENTER,
                  spaceAfter: 40,
                }),
              ],
            }),
          ],
        }),
      ],
    }),
    p("Mengetahui", { align: AlignmentType.CENTER, spaceBefore: 120, spaceAfter: 20 }),
    p(`Ketua Umum ${org.org_short}`, { align: AlignmentType.CENTER, spaceAfter: 640 }),
    p(form.ketuaUmum || org.ketua_umum, {
      bold: true,
      underline: true,
      align: AlignmentType.CENTER,
      spaceAfter: 0,
    }),
  ];
}

function getPageSizeProps(paperSize: DocumentFormState["paperSize"]) {
  if (paperSize === "AMPLOP") {
    return {
      width: convertMillimetersToTwip(220),
      height: convertMillimetersToTwip(110),
      orientation: PageOrientation.LANDSCAPE,
    };
  }
  if (paperSize === "F4") {
    return {
      width: convertMillimetersToTwip(215),
      height: convertMillimetersToTwip(330),
      orientation: PageOrientation.PORTRAIT,
    };
  }
  return {
    width: convertMillimetersToTwip(210),
    height: convertMillimetersToTwip(297),
    orientation: PageOrientation.PORTRAIT,
  };
}

function buildStandardLetterSection(params: {
  org: OrganizationSettings;
  form: DocumentFormState;
  logoBuffer: ArrayBuffer | null;
  letterNumber: string;
  subject: string;
  recipientName: string;
  recipientPrefix?: string;
  attachment?: string;
  bodyParagraph: Paragraph;
  closingText: string;
  signatureMode?: "panitia_dan_ketum" | "ketum_dan_tuan_tanah";
}) {
  const { org, form, logoBuffer } = params;
  const city = form.letterCity?.trim() || "Gorontalo";
  const cityDate = `${city}, ${formatIndonesianDate(form.letterDateIso)}`;

  return {
    properties: {
      page: {
        size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
        margin: {
          top: convertMillimetersToTwip(15),
          bottom: convertMillimetersToTwip(15),
          left: convertMillimetersToTwip(22),
          right: convertMillimetersToTwip(20),
        },
      },
    },
    children: [
      ...buildKopSurat(org, form, logoBuffer, "panitia"),
      ...buildMetaAndAddress({
        letterNumber: params.letterNumber,
        attachment: params.attachment ?? form.attachment,
        subject: params.subject,
        cityDate,
        recipientLabel: params.recipientName,
        recipientPrefix: params.recipientPrefix,
      }),
      p("Assalamualaikum Wr. Wb.", { italics: true, spaceAfter: 80 }),
      p("Dengan hormat,", { firstLine: 720, spaceAfter: 60 }),
      p(
        "Salam dan teriring doa, semoga Tuhan Yang Maha Esa mencurahkan rahmat kepada kita dalam menjalankan aktivitas sehari-hari. Aamiin.",
        { align: AlignmentType.JUSTIFIED, firstLine: 720, spaceAfter: 100 }
      ),
      params.bodyParagraph,
      buildEventDetailTable(form),
      p(params.closingText, {
        align: AlignmentType.JUSTIFIED,
        firstLine: 720,
        spaceBefore: 120,
        spaceAfter: 80,
      }),
      p("Wassalamu alaikum Wr. Wb.", { italics: true, spaceAfter: 120 }),
      ...buildSignatureBlock(org, form, params.signatureMode ?? "panitia_dan_ketum"),
    ],
  };
}

export async function exportDocumentToDocx(
  org: OrganizationSettings,
  form: DocumentFormState,
  recipients: Recipient[]
): Promise<void> {
  const logoBuffer = await loadLogoBuffer();
  const selectedRecipients = recipients.filter((r) =>
    form.selectedRecipientIds.includes(r.id)
  );
  const targetList =
    selectedRecipients.length > 0
      ? selectedRecipients.map((r) => r.name)
      : [form.singleRecipient || "(Nama Penerima)"];

  const city = form.letterCity?.trim() || "Gorontalo";
  const sections: { properties: object; children: (Paragraph | Table)[] }[] = [];

  if (form.template === "undangan" || form.template === "permohonan_dana") {
    const isDana = form.template === "permohonan_dana";
    const num = buildLetterNumber({
      sequenceNumber: form.startNumber,
      letterClass: form.letterClass,
      activityCode: form.activityCode,
      orgShort: org.org_short,
      isoDate: form.letterDateIso,
    });
    const body = new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { firstLine: 720 },
      spacing: { after: 120, line: 276 },
      children: [
        new TextRun({ text: "Sehubungan dengan adanya kegiatan ", font: FONT, size: SIZE_12 }),
        new TextRun({ text: form.activityName, font: FONT, size: SIZE_12, bold: true }),
        new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
        new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
        new TextRun({ text: " dengan Tema ", font: FONT, size: SIZE_12 }),
        new TextRun({ text: `“${form.theme}”`, font: FONT, size: SIZE_12, bold: true }),
        new TextRun({
          text: isDana
            ? ". Maka dengan ini kami memberikan surat permohonan dana kepada Bapak/Ibu Saudara(i) untuk kegiatan tersebut. Yang InsyaAllah akan dilaksanakan pada:"
            : ". Maka dengan ini kami memohon kepada Bapak/Ibu Saudara(i) agar kiranya dapat hadir pada kegiatan tersebut. Yang InsyaAllah akan dilaksanakan pada:",
          font: FONT,
          size: SIZE_12,
        }),
      ],
    });
    sections.push(
      buildStandardLetterSection({
        org,
        form,
        logoBuffer,
        letterNumber: num,
        subject: isDana ? "Permohonan Dana" : "Undangan",
        recipientName: form.singleRecipient || "(Nama Penerima)",
        bodyParagraph: body,
        closingText: isDana
          ? "Demikian surat permohonan dana ini kami buat, atas perhatian dan bantuannya kami ucapkan terima kasih."
          : "Demikian surat undangan ini kami buat, atas perhatiannya kami ucapkan terima kasih.",
      })
    );
  } else if (form.template === "batch_undangan_dana") {
    let seq = form.startNumber;
    for (const name of targetList) {
      const undanganNum = buildLetterNumber({
        sequenceNumber: seq++,
        letterClass: form.letterClass,
        activityCode: form.activityCode,
        orgShort: org.org_short,
        isoDate: form.letterDateIso,
      });
      sections.push(
        buildStandardLetterSection({
          org,
          form,
          logoBuffer,
          letterNumber: undanganNum,
          subject: "Undangan",
          recipientName: name,
          bodyParagraph: new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 720 },
            spacing: { after: 120, line: 276 },
            children: [
              new TextRun({ text: "Sehubungan dengan adanya kegiatan ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: form.activityName, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({ text: " dengan Tema ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: `“${form.theme}”`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({
                text: ". Maka dengan ini kami memohon kepada Bapak/Ibu Saudara(i) agar kiranya dapat hadir pada kegiatan tersebut. Yang InsyaAllah akan dilaksanakan pada:",
                font: FONT,
                size: SIZE_12,
              }),
            ],
          }),
          closingText:
            "Demikian surat undangan ini kami buat, atas perhatiannya kami ucapkan terima kasih.",
        })
      );

      const danaNum = buildLetterNumber({
        sequenceNumber: seq++,
        letterClass: form.letterClass,
        activityCode: form.activityCode,
        orgShort: org.org_short,
        isoDate: form.letterDateIso,
      });
      sections.push(
        buildStandardLetterSection({
          org,
          form,
          logoBuffer,
          letterNumber: danaNum,
          subject: "Permohonan Dana",
          recipientName: name,
          bodyParagraph: new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 720 },
            spacing: { after: 120, line: 276 },
            children: [
              new TextRun({ text: "Sehubungan dengan adanya kegiatan ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: form.activityName, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({ text: " dengan Tema ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: `“${form.theme}”`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({
                text: ". Maka dengan ini kami memberikan surat permohonan dana kepada Bapak/Ibu Saudara(i) untuk kegiatan tersebut. Yang InsyaAllah akan dilaksanakan pada:",
                font: FONT,
                size: SIZE_12,
              }),
            ],
          }),
          closingText:
            "Demikian surat permohonan dana ini kami buat, atas perhatian dan bantuannya kami ucapkan terima kasih.",
        })
      );
    }
  } else if (form.template === "undangan_pemateri") {
    const num = buildLetterNumber({
      sequenceNumber: form.startNumber,
      letterClass: form.letterClass,
      activityCode: form.activityCode,
      orgShort: org.org_short,
      isoDate: form.letterDateIso,
    });
    const year = form.letterDateIso.split("-")[0] || "2026";
    sections.push(
      buildStandardLetterSection({
        org,
        form,
        logoBuffer,
        letterNumber: num,
        subject: "Undangan Pemateri",
        recipientName: form.singleRecipient || "(Nama Pemateri)",
        bodyParagraph: new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: 720 },
          spacing: { after: 120, line: 276 },
          children: [
            new TextRun({ text: "Dalam rangka pelaksanaan kegiatan ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: `${form.activityName} tahun ${year}`, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: `${org.org_name}`, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " dengan Tema ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: `“${form.theme}”`, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({
              text: ", kami selaku panitia pelaksana mengundang saudara(i) untuk berkenan hadir dan memberikan materi ",
              font: FONT,
              size: SIZE_12,
            }),
            new TextRun({
              text: form.materialTitle || "(Nama Materi)",
              font: FONT,
              size: SIZE_12,
              bold: true,
            }),
            new TextRun({
              text: " dalam kegiatan tersebut, yang InsyaAllah akan dilaksanakan pada:",
              font: FONT,
              size: SIZE_12,
            }),
          ],
        }),
        closingText:
          "Demikian surat undangan ini kami buat, atas perhatiannya kami ucapkan terima kasih.",
      })
    );
  } else if (form.template === "sosialisasi_sekolah") {
    const num = buildLetterNumber({
      sequenceNumber: form.startNumber,
      letterClass: "B",
      activityCode: form.activityCode || "SOSIALISASI",
      orgShort: org.org_short,
      isoDate: form.letterDateIso,
    });
    const year = form.letterDateIso.split("-")[0] || "2026";

    sections.push(
      buildStandardLetterSection({
        org,
        form,
        logoBuffer,
        letterNumber: num,
        attachment: form.includeSocializationAttachment ? "1" : form.attachment,
        subject: "Permohonan Sosialisasi",
        recipientName: form.singleRecipient || "Kepala Sekolah SMKN 1 MOILONG",
        bodyParagraph: new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: 720 },
          spacing: { after: 120, line: 276 },
          children: [
            new TextRun({ text: "Sehubungan dengan ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: form.activityName || "Sosialisasi", font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
            new TextRun({
              text: `Forum Komunikasi Mahasiswa Toili Gorontalo (${org.org_short})`,
              font: FONT,
              size: SIZE_12,
              bold: true,
            }),
            new TextRun({
              text: ` tahun ${year}, maka dengan ini kami memohon kepada Bapak/Ibu Kepala Sekolah agar sekiranya dapat memberikan izin kepada kami untuk melaksanakan sosialisasi, yang InsyaAllah akan dilaksanakan pada:`,
              font: FONT,
              size: SIZE_12,
            }),
          ],
        }),
        closingText:
          "Demikian surat permohonan ini kami buat, atas perhatiannya kami ucapkan terima kasih.",
      })
    );

    if (form.includeSocializationAttachment) {
      const rows = [
        new TableRow({
          tableHeader: true,
          children: ["NO", "HARI/ TANGGAL", "NAMA-NAMA SEKOLAH"].map((h, i) => {
            const widths = [10, 32, 58];
            return new TableCell({
              width: { size: widths[i], type: WidthType.PERCENTAGE },
              borders: THIN_BORDER,
              children: [p(h, { bold: true, align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
            });
          }),
        }),
        ...form.socializationSchedule.map((row, idx) =>
          new TableRow({
            children: [
              new TableCell({
                borders: THIN_BORDER,
                children: [p(`${idx + 1}.`, { align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
              }),
              new TableCell({
                borders: THIN_BORDER,
                children: [p(row.dateLabel, { size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
              }),
              new TableCell({
                borders: THIN_BORDER,
                children: [p(row.schools, { size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
              }),
            ],
          })
        ),
      ];

      sections.push({
        properties: {
          page: {
            size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
            margin: {
              top: convertMillimetersToTwip(15),
              bottom: convertMillimetersToTwip(15),
              left: convertMillimetersToTwip(20),
              right: convertMillimetersToTwip(20),
            },
          },
        },
        children: [
          ...buildKopSurat(org, form, logoBuffer, "panitia"),
          p("Lampiran 1", { spaceAfter: 20 }),
          p("Berikut Jadwal Lampiran Sosialisasi FKMT Gorontalo", { spaceAfter: 140 }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
        ],
      });
    }
  } else if (form.template === "peminjaman_fasilitas") {
    const num = buildLetterNumber({
      sequenceNumber: form.startNumber,
      letterClass: "B",
      activityCode: form.activityCode || "MUSKER",
      orgShort: org.org_short,
      isoDate: form.letterDateIso,
    });
    const targetName =
      form.singleRecipient || "Pimpinan Badan Kesatuan Bangsa & Politik Provinsi Gorontalo";

    sections.push(
      buildStandardLetterSection({
        org,
        form,
        logoBuffer,
        letterNumber: num,
        attachment: form.includeFacilityAttachment ? "1" : form.attachment,
        subject: "Peminjaman Fasilitas",
        recipientName: targetName,
        bodyParagraph: new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: 720 },
          spacing: { after: 120, line: 276 },
          children: [
            new TextRun({ text: "Sehubungan dengan adanya ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: form.activityName, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: org.org_name, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: ", maka dengan ini kami memohon kepada ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: targetName, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({
              text: " untuk dapat berkenan memberikan izin peminjaman fasilitas sebagaimana terlampir dalam lampiran. Adapun kegiatan tersebut akan dilaksanakan pada:",
              font: FONT,
              size: SIZE_12,
            }),
          ],
        }),
        closingText:
          "Demikian surat permohonan ini kami sampaikan, atas perhatian dan kebijaksanaannya kami ucapkan banyak terima kasih.",
      })
    );

    if (form.includeFacilityAttachment) {
      const rows = [
        new TableRow({
          tableHeader: true,
          children: ["No", "Nama", "Jumlah"].map((h, i) => {
            const widths = [10, 62, 28];
            return new TableCell({
              width: { size: widths[i], type: WidthType.PERCENTAGE },
              borders: THIN_BORDER,
              children: [p(h, { align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
            });
          }),
        }),
        ...form.facilityItems.map((item, idx) =>
          new TableRow({
            children: [
              new TableCell({
                borders: THIN_BORDER,
                children: [p(`${idx + 1}.`, { align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
              }),
              new TableCell({
                borders: THIN_BORDER,
                children: [p(item.name, { align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
              }),
              new TableCell({
                borders: THIN_BORDER,
                children: [p(item.quantity, { align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 60, spaceBefore: 60 })],
              }),
            ],
          })
        ),
      ];

      sections.push({
        properties: {
          page: {
            size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
            margin: {
              top: convertMillimetersToTwip(15),
              bottom: convertMillimetersToTwip(15),
              left: convertMillimetersToTwip(20),
              right: convertMillimetersToTwip(20),
            },
          },
        },
        children: [
          ...buildKopSurat(org, form, logoBuffer, "panitia"),
          p("Fasilitas yang ingin dipinjam :", { spaceAfter: 120 }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
        ],
      });
    }
  } else if (form.template === "peminjaman_lokasi") {
    let seq = form.startNumber;
    const village = form.villageName || "Desa Bonuo";
    const hamlet = form.hamletName || "Dusun II";

    if (form.locationVariant === "ayahanda_desa" || form.locationVariant === "semua_paket") {
      const num = buildLetterNumber({
        sequenceNumber: seq++,
        letterClass: "B",
        activityCode: form.activityCode,
        orgShort: org.org_short,
        isoDate: form.letterDateIso,
      });
      sections.push(
        buildStandardLetterSection({
          org,
          form,
          logoBuffer,
          letterNumber: num,
          subject: "Permohonan Izin",
          recipientPrefix: "Kepada Yth.",
          recipientName: `Ayahanda ${village}`,
          bodyParagraph: new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 720 },
            spacing: { after: 120, line: 276 },
            children: [
              new TextRun({ text: `Sehubungan akan diadakannya kegiatan ${form.activityName} oleh `, font: FONT, size: SIZE_12 }),
              new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({
                text: ` periode ${form.period}, maka dengan ini kami memohon kepada Ayahanda ${village} untuk dapat berkenan memberikan izin peminjaman tempat di ${village}. Adapun kegiatan tersebut InsyaAllah akan dilaksanakan pada:`,
                font: FONT,
                size: SIZE_12,
              }),
            ],
          }),
          closingText:
            "Demikian surat ini kami buat atas perhatian dan respon yang baik, kami ucapkan terima kasih.",
        })
      );
    }

    if (form.locationVariant === "warga_dan_persetujuan" || form.locationVariant === "semua_paket") {
      const num = buildLetterNumber({
        sequenceNumber: seq++,
        letterClass: "B",
        activityCode: form.activityCode,
        orgShort: org.org_short,
        isoDate: form.letterDateIso,
      });
      sections.push(
        buildStandardLetterSection({
          org,
          form,
          attachment: "1",
          logoBuffer,
          letterNumber: num,
          subject: "Permohonan Izin",
          recipientPrefix: "Kepada Yth.",
          recipientName: `Bapak/Ibu Warga ${village}, ${hamlet}`,
          bodyParagraph: new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 720 },
            spacing: { after: 120, line: 276 },
            children: [
              new TextRun({ text: `Sehubungan akan diadakannya kegiatan ${form.activityName} oleh `, font: FONT, size: SIZE_12 }),
              new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({
                text: ` periode ${form.period}, maka dengan ini kami memohon kepada Bapak/Ibu Warga ${village} untuk dapat berkenan memberikan izin pelaksanaan kegiatan di ${village}. Adapun kegiatan tersebut InsyaAllah akan dilaksanakan pada:`,
                font: FONT,
                size: SIZE_12,
              }),
            ],
          }),
          closingText:
            "Demikian surat ini kami buat atas perhatian dan respon yang baik, kami ucapkan terima kasih.",
        })
      );

      const rows = [
        new TableRow({
          tableHeader: true,
          children: ["No", "Nama Lengkap", "Alamat / Blok Rumah", "Tanda Tangan"].map((h, i) => {
            const widths = [8, 34, 34, 24];
            return new TableCell({
              width: { size: widths[i], type: WidthType.PERCENTAGE },
              borders: THIN_BORDER,
              verticalAlign: VerticalAlign.CENTER,
              children: [p(h, { bold: true, align: AlignmentType.CENTER, spaceAfter: 60, spaceBefore: 60 })],
            });
          }),
        }),
        ...Array.from({ length: form.consentRows || 10 }, (_, idx) =>
          new TableRow({
            children: [
              new TableCell({
                borders: THIN_BORDER,
                children: [p(`${idx + 1}.`, { align: AlignmentType.CENTER, spaceAfter: 160, spaceBefore: 160 })],
              }),
              new TableCell({ borders: THIN_BORDER, children: [p("")] }),
              new TableCell({ borders: THIN_BORDER, children: [p("")] }),
              new TableCell({ borders: THIN_BORDER, children: [p("")] }),
            ],
          })
        ),
      ];

      sections.push({
        properties: {
          page: {
            size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
            margin: {
              top: convertMillimetersToTwip(15),
              bottom: convertMillimetersToTwip(15),
              left: convertMillimetersToTwip(20),
              right: convertMillimetersToTwip(20),
            },
          },
        },
        children: [
          ...buildKopSurat(org, form, logoBuffer, "panitia"),
          p("LEMBAR PERSETUJUAN WARGA / TETANGGA", {
            bold: true,
            align: AlignmentType.CENTER,
            spaceAfter: 140,
          }),
          buildEventDetailTable(form),
          new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 720 },
            spacing: { before: 120, after: 160, line: 276 },
            children: [
              new TextRun({
                text: "Dengan membubuhkan tanda tangan di bawah ini, kami selaku warga/tetangga di sekitar lokasi kegiatan menyatakan ",
                font: FONT,
                size: SIZE_12,
              }),
              new TextRun({ text: "TIDAK KEBERATAN", font: FONT, size: SIZE_12, bold: true }),
              new TextRun({ text: " dan ", font: FONT, size: SIZE_12 }),
              new TextRun({ text: "MEMBERIKAN IZIN", font: FONT, size: SIZE_12, bold: true }),
              new TextRun({
                text: " atas penyelenggaraan kegiatan tersebut, dengan harapan pihak penyelenggara tetap menjaga ketertiban, keamanan, dan kebersihan lingkungan.",
                font: FONT,
                size: SIZE_12,
              }),
            ],
          }),
          new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
        ],
      });
    }

    if (form.locationVariant === "tuan_tanah" || form.locationVariant === "semua_paket") {
      const num = buildLetterNumber({
        sequenceNumber: seq++,
        letterClass: "B",
        activityCode: form.activityCode,
        orgShort: org.org_short,
        isoDate: form.letterDateIso,
      });
      sections.push(
        buildStandardLetterSection({
          org,
          form,
          logoBuffer,
          letterNumber: num,
          subject: "Permohonan Izin",
          recipientPrefix: "Kepada Yth.",
          recipientName: "Tuan Tanah",
          bodyParagraph: new Paragraph({
            alignment: AlignmentType.JUSTIFIED,
            indent: { firstLine: 720 },
            spacing: { after: 120, line: 276 },
            children: [
              new TextRun({ text: `Sehubungan akan diadakannya kegiatan ${form.activityName} oleh `, font: FONT, size: SIZE_12 }),
              new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
              new TextRun({
                text: ` periode ${form.period}, maka dengan ini kami memohon kepada tuan tanah pemilik lahan untuk dapat berkenan memberikan izin peminjaman tempat di ${village}. Adapun kegiatan tersebut InsyaAllah akan dilaksanakan pada:`,
                font: FONT,
                size: SIZE_12,
              }),
            ],
          }),
          closingText:
            "Demikian surat ini kami buat atas perhatian dan respon yang baik, kami ucapkan terima kasih.",
          signatureMode: "ketum_dan_tuan_tanah",
        })
      );
    }
  } else if (form.template === "amplop_batch") {
    for (const name of targetList) {
      sections.push({
        properties: {
          page: {
            size: getPageSizeProps("AMPLOP"),
            margin: {
              top: convertMillimetersToTwip(10),
              bottom: convertMillimetersToTwip(10),
              left: convertMillimetersToTwip(15),
              right: convertMillimetersToTwip(15),
            },
          },
        },
        children: [
          ...buildKopSurat(org, form, logoBuffer, "panitia"),
          p("Yth.", { indentLeft: 3200, spaceBefore: 360, spaceAfter: 60 }),
          p(name, { bold: true, indentLeft: 3200, spaceAfter: 60 }),
          p("di -", { indentLeft: 3600, spaceAfter: 60 }),
          p("Tempat", { underline: true, indentLeft: 4000, spaceAfter: 0 }),
        ],
      });
    }
  } else if (form.template === "absensi") {
    const colHeaders = ["No", "Nama", "Alamat", "No HP/WA", "Jurusan", "Ttd"];
    const colWidths = [7, 25, 22, 18, 16, 12];
    const rows = [
      new TableRow({
        tableHeader: true,
        children: colHeaders.map(
          (h, i) =>
            new TableCell({
              width: { size: colWidths[i], type: WidthType.PERCENTAGE },
              borders: THIN_BORDER,
              children: [p(h, { bold: true, align: AlignmentType.CENTER, size: SIZE_11, spaceAfter: 40, spaceBefore: 40 })],
            })
        ),
      }),
      ...Array.from({ length: form.attendanceRows || 20 }, (_, idx) =>
        new TableRow({
          children: [
            new TableCell({
              borders: THIN_BORDER,
              children: [p(`${idx + 1}`, { align: AlignmentType.CENTER, size: SIZE_10, spaceAfter: 80, spaceBefore: 80 })],
            }),
            ...Array.from({ length: 5 }, () =>
              new TableCell({ borders: THIN_BORDER, children: [p("", { size: SIZE_10 })] })
            ),
          ],
        })
      ),
    ];

    const titleText =
      form.attendanceMode === "daftar" ? "DAFTAR HADIR" : "ABSENSI PESERTA";

    const metaBlocks: Paragraph[] =
      form.attendanceMode === "per_materi"
        ? [
            p(`Materi    : ${form.attendanceTopic || ""}`, { spaceAfter: 40 }),
            p(`Pemateri : ${form.attendanceSpeaker || ""}`, { spaceAfter: 40 }),
            p(`Tanggal  : ${form.attendanceDateLabel || ""}`, { spaceAfter: 120 }),
          ]
        : [
            p(titleText, { bold: true, underline: true, align: AlignmentType.CENTER, spaceAfter: 80 }),
            p(`Tanggal : ${form.attendanceDateLabel || ""}`, { align: AlignmentType.RIGHT, spaceAfter: 100 }),
          ];

    sections.push({
      properties: {
        page: {
          size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
          margin: {
            top: convertMillimetersToTwip(15),
            bottom: convertMillimetersToTwip(15),
            left: convertMillimetersToTwip(18),
            right: convertMillimetersToTwip(18),
          },
        },
      },
      children: [
        ...buildKopSurat(org, form, logoBuffer, "peserta"),
        ...metaBlocks,
        new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }),
      ],
    });
  } else if (form.template === "formulir_pendaftaran") {
    const fields = [
      "Nama Lengkap",
      "Tempat/tgl lahir",
      "Jenis Kelamin",
      "Universitas",
      "Fakultas",
      "Jurusan/Prodi",
      "Semester",
      "No. Telp",
      "Email",
      "Alamat Tinggal",
      "Daerah Asal",
      "Hobi",
      "Riwayat Penyakit",
      "Alasan bergabung",
    ];
    const formTable = new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: fields.map(
        (f) =>
          new TableRow({
            children: [
              new TableCell({
                width: { size: 30, type: WidthType.PERCENTAGE },
                borders: NO_BORDER,
                children: [p(f, { spaceAfter: 100 })],
              }),
              new TableCell({
                width: { size: 70, type: WidthType.PERCENTAGE },
                borders: NO_BORDER,
                children: [p(":", { spaceAfter: 100 })],
              }),
            ],
          })
      ),
    });

    sections.push({
      properties: {
        page: {
          size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
          margin: {
            top: convertMillimetersToTwip(15),
            bottom: convertMillimetersToTwip(15),
            left: convertMillimetersToTwip(22),
            right: convertMillimetersToTwip(20),
          },
        },
      },
      children: [
        ...buildKopSurat(org, form, logoBuffer, "pengurus"),
        p("FORMULIR PENDAFTARAN", { bold: true, underline: true, align: AlignmentType.CENTER, spaceAfter: 180 }),
        p("Saya yang bertanda tangan di bawah ini :", { spaceAfter: 100 }),
        formTable,
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: 720 },
          spacing: { before: 160, after: 100, line: 276 },
          children: [
            new TextRun({ text: "Dengan keterangan di atas, saya bersedia menjadi anggota ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " dan siap mengikuti segala bentuk kegiatan yang dilaksanakan organisasi tersebut.", font: FONT, size: SIZE_12 }),
          ],
        }),
        p(
          "Demikian surat ini dibuat dengan sebenarnya dan tanpa adanya paksaan dari pihak-pihak tertentu.",
          { align: AlignmentType.JUSTIFIED, firstLine: 720, spaceAfter: 320 }
        ),
        p(`${city},     ${form.monthYearLabel}`, { bold: true, align: AlignmentType.RIGHT, spaceAfter: 40 }),
        p("Calon Peserta", { bold: true, align: AlignmentType.RIGHT, spaceAfter: 720 }),
        p(".......................................", { bold: true, align: AlignmentType.RIGHT }),
      ],
    });
  } else if (form.template === "izin_orang_tua") {
    const parentFields = ["Nama", "No. Telp", "Alamat"];
    const childFields = ["Nama", "Alamat", "Pekerjaan"];
    const makeTable = (items: string[]) =>
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: items.map(
          (f) =>
            new TableRow({
              children: [
                new TableCell({ width: { size: 28, type: WidthType.PERCENTAGE }, borders: NO_BORDER, children: [p(f, { spaceAfter: 100 })] }),
                new TableCell({ width: { size: 72, type: WidthType.PERCENTAGE }, borders: NO_BORDER, children: [p(":", { spaceAfter: 100 })] }),
              ],
            })
        ),
      });

    sections.push({
      properties: {
        page: {
          size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
          margin: {
            top: convertMillimetersToTwip(15),
            bottom: convertMillimetersToTwip(15),
            left: convertMillimetersToTwip(22),
            right: convertMillimetersToTwip(20),
          },
        },
      },
      children: [
        ...buildKopSurat(org, form, logoBuffer, "pengurus"),
        p("SURAT IZIN ORANG TUA/WALI", { bold: true, underline: true, align: AlignmentType.CENTER, spaceAfter: 180 }),
        p("Saya yang bertanda tangan di bawah ini :", { spaceAfter: 100 }),
        makeTable(parentFields),
        p("Selaku Orang tua/wali dari Calon Peserta :", { spaceBefore: 120, spaceAfter: 100 }),
        makeTable(childFields),
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: 720 },
          spacing: { before: 180, after: 100, line: 276 },
          children: [
            new TextRun({ text: "Dengan ini mengetahui, menyetujui dan memberi izin kepada anak kami di atas untuk mengikuti kegiatan ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: form.activityName.toUpperCase(), font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " oleh ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: " dan akan memberikan dukungan sepenuhnya.", font: FONT, size: SIZE_12 }),
          ],
        }),
        p(
          "Demikian surat izin ini dibuat secara sadar dan sebenarnya tanpa adanya paksaan dari pihak-pihak manapun.",
          { align: AlignmentType.JUSTIFIED, firstLine: 720, spaceAfter: 360 }
        ),
        p(`${city},     ${form.monthYearLabel}`, { bold: true, align: AlignmentType.RIGHT, spaceAfter: 40 }),
        p("Orang tua/wali", { bold: true, align: AlignmentType.RIGHT, spaceAfter: 240 }),
        p("[ Materai 10.000 ]", { align: AlignmentType.RIGHT, size: SIZE_10, spaceAfter: 360 }),
        p(".......................................", { bold: true, align: AlignmentType.RIGHT }),
      ],
    });
  } else if (form.template === "surat_pernyataan") {
    sections.push({
      properties: {
        page: {
          size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
          margin: {
            top: convertMillimetersToTwip(15),
            bottom: convertMillimetersToTwip(15),
            left: convertMillimetersToTwip(22),
            right: convertMillimetersToTwip(20),
          },
        },
      },
      children: [
        ...buildKopSurat(org, form, logoBuffer, "pengurus"),
        p("SURAT PERNYATAAN", { bold: true, underline: true, align: AlignmentType.CENTER, spaceAfter: 200 }),
        p("Yang bertanda tangan di bawah ini :", { spaceAfter: 100 }),
        p("Nama        :", { spaceAfter: 80 }),
        p("No. Telp    :", { spaceAfter: 160 }),
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: 720 },
          spacing: { after: 120, line: 276 },
          children: [
            new TextRun({ text: "Dengan ini menyatakan siap ditempa menjadi anggota baru ", font: FONT, size: SIZE_12 }),
            new TextRun({ text: `${org.org_name} ${org.org_city}`, font: FONT, size: SIZE_12, bold: true }),
            new TextRun({ text: ", bersedia mengikuti semua proses, mematuhi setiap peraturan dan menerima sanksi apabila melanggar peraturan yang berlaku.", font: FONT, size: SIZE_12 }),
          ],
        }),
        p(
          "Demikian surat ini dibuat secara sadar dan dengan sebenarnya tanpa adanya paksaan dari pihak-pihak tertentu.",
          { align: AlignmentType.JUSTIFIED, firstLine: 720, spaceAfter: 480 }
        ),
        p(`${city},     ${form.monthYearLabel}`, { bold: true, align: AlignmentType.RIGHT, spaceAfter: 40 }),
        p("Calon Peserta", { bold: true, align: AlignmentType.RIGHT, spaceAfter: 720 }),
        p(".......................................", { bold: true, align: AlignmentType.RIGHT }),
      ],
    });
  } else if (form.template === "sop_kegiatan") {
    sections.push({
      properties: {
        page: {
          size: getPageSizeProps(form.paperSize === "AMPLOP" ? "A4" : form.paperSize),
          margin: {
            top: convertMillimetersToTwip(15),
            bottom: convertMillimetersToTwip(15),
            left: convertMillimetersToTwip(22),
            right: convertMillimetersToTwip(20),
          },
        },
      },
      children: [
        ...buildKopSurat(org, form, logoBuffer, "panitia"),
        p("STANDAR OPERASIONAL PROSEDUR (SOP)", { bold: true, underline: true, align: AlignmentType.CENTER, spaceAfter: 180 }),
        p("Standar Operasional Prosedur (SOP) Panitia", { bold: true, spaceAfter: 80 }),
        ...form.sopPanitia.map((item, idx) => p(`${idx + 1})  ${item}`, { indentLeft: 360, spaceAfter: 60 })),
        p("Standar Operasional Prosedur (SOP) Peserta", { bold: true, spaceBefore: 160, spaceAfter: 80 }),
        ...form.sopPeserta.map((item, idx) => p(`${idx + 1})  ${item}`, { indentLeft: 360, spaceAfter: 60 })),
      ],
    });
  }

  const doc = new Document({ sections });
  const blob = await Packer.toBlob(doc);
  const safeCode = (form.activityCode || "FKMT").replace(/[^a-zA-Z0-9_-]/g, "");
  saveAs(blob, `SIMARIS_${form.template}_${safeCode}_${form.letterDateIso}.docx`);
}

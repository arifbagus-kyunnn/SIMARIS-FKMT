"use client";

import React from "react";
import { DocumentFormState, OrganizationSettings, Recipient } from "@/types/simaris";
import { buildLetterNumber, formatIndonesianDate } from "@/lib/numbering";
import { KopSurat } from "@/components/KopSurat";

interface DocumentPreviewProps {
  org: OrganizationSettings;
  form: DocumentFormState;
  recipients: Recipient[];
}

function PrintPageStyle({ paperSize }: { paperSize: DocumentFormState["paperSize"] }) {
  const sizeRule =
    paperSize === "AMPLOP"
      ? "220mm 110mm"
      : paperSize === "F4"
      ? "215mm 330mm"
      : "210mm 297mm";

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `@media print { @page { size: ${sizeRule}; margin: 0; } }`,
      }}
    />
  );
}

function SignatureBlock({
  org,
  form,
  mode = "panitia_dan_ketum",
}: {
  org: OrganizationSettings;
  form: DocumentFormState;
  mode?: "panitia_dan_ketum" | "ketum_dan_tuan_tanah";
}) {
  if (mode === "ketum_dan_tuan_tanah") {
    return (
      <div className="mt-6 grid grid-cols-2 gap-8 text-center text-[11.5pt] leading-snug break-inside-avoid">
        <div>
          <p>Ketua Umum {org.org_short}</p>
          <div className="h-14" />
          <p className="font-bold underline">{form.ketuaUmum || org.ketua_umum}</p>
        </div>
        <div>
          <p>Menyetujui,</p>
          <p>Tuan Tanah</p>
          <div className="h-10" />
          <p className="tracking-widest">_______________________</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 text-[11.5pt] leading-snug break-inside-avoid">
      <p className="mb-2 text-center">Panitia Pelaksana</p>
      <div className="grid grid-cols-2 gap-8 text-center">
        <div>
          <p>Ketua Panitia</p>
          <div className="h-12" />
          <p className="font-bold underline">{form.ketuaPanitia || "____________________"}</p>
        </div>
        <div>
          <p>Sekretaris Panitia</p>
          <div className="h-12" />
          <p className="font-bold underline">{form.sekretarisPanitia || "____________________"}</p>
        </div>
      </div>
      <div className="mt-3 text-center">
        <p>Mengetahui</p>
        <p>Ketua Umum {org.org_short}</p>
        <div className="h-12" />
        <p className="font-bold underline">{form.ketuaUmum || org.ketua_umum}</p>
      </div>
    </div>
  );
}

function LetterShell({
  paperSize,
  children,
}: {
  paperSize: DocumentFormState["paperSize"];
  children: React.ReactNode;
}) {
  const sizeClass =
    paperSize === "AMPLOP"
      ? "doc-sheet doc-sheet-amplop"
      : paperSize === "F4"
      ? "doc-sheet doc-sheet-f4"
      : "doc-sheet doc-sheet-a4";

  return (
    <div
      className={`${sizeClass} mx-auto mb-6 bg-white font-serif text-[11.5pt] leading-[1.38] text-black shadow-md ring-1 ring-slate-200 print:mb-0 print:shadow-none print:ring-0`}
    >
      {children}
    </div>
  );
}

function StandardLetterPage({
  org,
  form,
  letterNumber,
  subject,
  recipientName,
  recipientPrefix = "Yth.",
  attachment,
  body,
  closing,
  signatureMode = "panitia_dan_ketum",
}: {
  org: OrganizationSettings;
  form: DocumentFormState;
  letterNumber: string;
  subject: string;
  recipientName: string;
  recipientPrefix?: string;
  attachment?: string;
  body: React.ReactNode;
  closing: string;
  signatureMode?: "panitia_dan_ketum" | "ketum_dan_tuan_tanah";
}) {
  const city = form.letterCity?.trim() || "Gorontalo";
  const cityDate = `${city}, ${formatIndonesianDate(form.letterDateIso)}`;

  return (
    <LetterShell paperSize={form.paperSize === "AMPLOP" ? "A4" : form.paperSize}>
      <KopSurat
        org={org}
        mode="panitia"
        activityName={form.activityName}
        headerYear={form.headerYear}
      />

      {/* Meta Surat */}
      <div className="mb-2.5 flex items-start justify-between gap-4">
        <table className="text-[11.5pt]">
          <tbody>
            <tr>
              <td className="w-14 align-top">No.</td>
              <td className="pr-2 align-top">:</td>
              <td className="align-top">{letterNumber}</td>
            </tr>
            <tr>
              <td className="align-top">Lamp.</td>
              <td className="pr-2 align-top">:</td>
              <td className="align-top">{attachment ?? (form.attachment || "-")}</td>
            </tr>
            <tr>
              <td className="align-top">Hal.</td>
              <td className="pr-2 align-top">:</td>
              <td className="align-top font-bold">{subject}</td>
            </tr>
          </tbody>
        </table>
        <div className="shrink-0 text-right">{cityDate}</div>
      </div>

      {/* Tujuan */}
      <div className="mb-3 pl-10">
        <p>{recipientPrefix}</p>
        <p className="font-bold">{recipientName}</p>
        <p className="pl-6">di -</p>
        <p className="pl-12 underline">Tempat</p>
      </div>

      {/* Isi */}
      <p className="mb-1.5 italic">Assalamualaikum Wr. Wb.</p>
      <p className="mb-1 indent-10">Dengan hormat,</p>
      <p className="mb-2 text-justify indent-10">
        Salam dan teriring doa, semoga Tuhan Yang Maha Esa mencurahkan rahmat kepada kita dalam
        menjalankan aktivitas sehari-hari. Aamiin.
      </p>
      <div className="mb-2.5 text-justify indent-10">{body}</div>

      {/* Detail Waktu & Tempat */}
      <table className="mb-2.5 ml-10 text-[11.5pt]">
        <tbody>
          <tr>
            <td className="w-32 py-0.5 align-top">Hari/Tanggal</td>
            <td className="pr-2 align-top">:</td>
            <td className="align-top">{form.eventDateText || "-"}</td>
          </tr>
          <tr>
            <td className="py-0.5 align-top">Tempat</td>
            <td className="pr-2 align-top">:</td>
            <td className="align-top">{form.eventLocation || "-"}</td>
          </tr>
          <tr>
            <td className="py-0.5 align-top">Pukul</td>
            <td className="pr-2 align-top">:</td>
            <td className="align-top">{form.eventTime || "-"}</td>
          </tr>
        </tbody>
      </table>

      <p className="mb-1.5 text-justify indent-10">{closing}</p>
      <p className="italic">Wassalamu alaikum Wr. Wb.</p>

      <SignatureBlock org={org} form={form} mode={signatureMode} />
    </LetterShell>
  );
}

export function DocumentPreview({ org, form, recipients }: DocumentPreviewProps) {
  const effectivePaper: DocumentFormState["paperSize"] =
    form.template === "amplop_batch"
      ? "AMPLOP"
      : form.paperSize === "AMPLOP"
      ? "A4"
      : form.paperSize;

  const selectedRecipients = recipients.filter((r) =>
    form.selectedRecipientIds.includes(r.id)
  );
  const targetList =
    selectedRecipients.length > 0
      ? selectedRecipients.map((r) => r.name)
      : [form.singleRecipient || "(Nama Penerima)"];

  let content: React.ReactNode = null;

  // 1 & 2. Undangan Satuan / Permohonan Dana Satuan
  if (form.template === "undangan" || form.template === "permohonan_dana") {
    const isDana = form.template === "permohonan_dana";
    const num = buildLetterNumber({
      sequenceNumber: form.startNumber,
      letterClass: form.letterClass,
      activityCode: form.activityCode,
      orgShort: org.org_short,
      isoDate: form.letterDateIso,
    });
    content = (
      <StandardLetterPage
        org={org}
        form={form}
        letterNumber={num}
        subject={isDana ? "Permohonan Dana" : "Undangan"}
        recipientName={form.singleRecipient || "(Nama Penerima)"}
        body={
          <>
            Sehubungan dengan adanya kegiatan <strong>{form.activityName}</strong> oleh{" "}
            <strong>
              {org.org_name} {org.org_city}
            </strong>{" "}
            dengan Tema <strong>“{form.theme}”</strong>. Maka dengan ini kami{" "}
            {isDana
              ? "memberikan surat permohonan dana kepada Bapak/Ibu Saudara(i) untuk kegiatan tersebut."
              : "memohon kepada Bapak/Ibu Saudara(i) agar kiranya dapat hadir pada kegiatan tersebut."}{" "}
            Yang InsyaAllah akan dilaksanakan pada:
          </>
        }
        closing={
          isDana
            ? "Demikian surat permohonan dana ini kami buat, atas perhatian dan bantuannya kami ucapkan terima kasih."
            : "Demikian surat undangan ini kami buat, atas perhatiannya kami ucapkan terima kasih."
        }
      />
    );
  } else if (form.template === "batch_undangan_dana") {
    let seq = form.startNumber;
    content = (
      <>
        {targetList.map((name, idx) => {
          const undanganNum = buildLetterNumber({
            sequenceNumber: seq++,
            letterClass: form.letterClass,
            activityCode: form.activityCode,
            orgShort: org.org_short,
            isoDate: form.letterDateIso,
          });
          const danaNum = buildLetterNumber({
            sequenceNumber: seq++,
            letterClass: form.letterClass,
            activityCode: form.activityCode,
            orgShort: org.org_short,
            isoDate: form.letterDateIso,
          });
          return (
            <React.Fragment key={`${name}-${idx}`}>
              <StandardLetterPage
                org={org}
                form={form}
                letterNumber={undanganNum}
                subject="Undangan"
                recipientName={name}
                body={
                  <>
                    Sehubungan dengan adanya kegiatan <strong>{form.activityName}</strong> oleh{" "}
                    <strong>
                      {org.org_name} {org.org_city}
                    </strong>{" "}
                    dengan Tema <strong>“{form.theme}”</strong>. Maka dengan ini kami memohon
                    kepada Bapak/Ibu Saudara(i) agar kiranya dapat hadir pada kegiatan tersebut.
                    Yang InsyaAllah akan dilaksanakan pada:
                  </>
                }
                closing="Demikian surat undangan ini kami buat, atas perhatiannya kami ucapkan terima kasih."
              />
              <StandardLetterPage
                org={org}
                form={form}
                letterNumber={danaNum}
                subject="Permohonan Dana"
                recipientName={name}
                body={
                  <>
                    Sehubungan dengan adanya kegiatan <strong>{form.activityName}</strong> oleh{" "}
                    <strong>
                      {org.org_name} {org.org_city}
                    </strong>{" "}
                    dengan Tema <strong>“{form.theme}”</strong>. Maka dengan ini kami memberikan
                    surat permohonan dana kepada Bapak/Ibu Saudara(i) untuk kegiatan tersebut. Yang
                    InsyaAllah akan dilaksanakan pada:
                  </>
                }
                closing="Demikian surat permohonan dana ini kami buat, atas perhatian dan bantuannya kami ucapkan terima kasih."
              />
            </React.Fragment>
          );
        })}
      </>
    );
  } else if (form.template === "undangan_pemateri") {
    const num = buildLetterNumber({
      sequenceNumber: form.startNumber,
      letterClass: form.letterClass,
      activityCode: form.activityCode,
      orgShort: org.org_short,
      isoDate: form.letterDateIso,
    });
    const year = form.letterDateIso.split("-")[0] || "2026";
    content = (
      <StandardLetterPage
        org={org}
        form={form}
        letterNumber={num}
        subject="Undangan Pemateri"
        recipientName={form.singleRecipient || "(Nama Pemateri)"}
        body={
          <>
            Dalam rangka pelaksanaan kegiatan{" "}
            <strong>
              {form.activityName} tahun {year}
            </strong>{" "}
            oleh <strong>{org.org_name}</strong> dengan Tema <strong>“{form.theme}”</strong>, kami
            selaku panitia pelaksana mengundang saudara(i) untuk berkenan hadir dan memberikan
            materi <strong>{form.materialTitle || "(Nama Materi)"}</strong> dalam kegiatan
            tersebut, yang InsyaAllah akan dilaksanakan pada:
          </>
        }
        closing="Demikian surat undangan ini kami buat, atas perhatiannya kami ucapkan terima kasih."
      />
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
    content = (
      <>
        <StandardLetterPage
          org={org}
          form={form}
          letterNumber={num}
          attachment={form.includeSocializationAttachment ? "1" : form.attachment}
          subject="Permohonan Sosialisasi"
          recipientName={form.singleRecipient || "Kepala Sekolah SMKN 1 MOILONG"}
          body={
            <>
              Sehubungan dengan <strong>{form.activityName || "Sosialisasi"}</strong> oleh{" "}
              <strong>
                Forum Komunikasi Mahasiswa Toili Gorontalo ({org.org_short})
              </strong>{" "}
              tahun {year}, maka dengan ini kami memohon kepada Bapak/Ibu Kepala Sekolah agar
              sekiranya dapat memberikan izin kepada kami untuk melaksanakan sosialisasi, yang
              InsyaAllah akan dilaksanakan pada:
            </>
          }
          closing="Demikian surat permohonan ini kami buat, atas perhatiannya kami ucapkan terima kasih."
        />

        {form.includeSocializationAttachment && (
          <LetterShell paperSize={effectivePaper}>
            <KopSurat
              org={org}
              mode="panitia"
              activityName={form.activityName || "SOSIALISASI"}
              headerYear={form.headerYear}
            />
            <p className="mb-0.5 text-[11pt]">Lampiran 1</p>
            <p className="mb-4 text-[11pt]">
              Berikut Jadwal Lampiran Sosialisasi FKMT Gorontalo
            </p>
            <table className="w-full border-collapse border border-black text-[10.5pt]">
              <thead>
                <tr>
                  <th className="w-12 border border-black py-2 text-center font-bold">NO</th>
                  <th className="w-48 border border-black py-2 text-center font-bold">
                    HARI/ TANGGAL
                  </th>
                  <th className="border border-black py-2 text-center font-bold">
                    NAMA-NAMA SEKOLAH
                  </th>
                </tr>
              </thead>
              <tbody>
                {form.socializationSchedule.map((row, idx) => (
                  <tr key={idx}>
                    <td className="border border-black px-2 py-2 text-center">{idx + 1}.</td>
                    <td className="border border-black px-2 py-2">{row.dateLabel}</td>
                    <td className="border border-black px-2 py-2">{row.schools}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </LetterShell>
        )}
      </>
    );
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
    content = (
      <>
        <StandardLetterPage
          org={org}
          form={form}
          letterNumber={num}
          attachment={form.includeFacilityAttachment ? "1" : form.attachment}
          subject="Peminjaman Fasilitas"
          recipientName={targetName}
          body={
            <>
              Sehubungan dengan adanya <strong>{form.activityName}</strong> oleh{" "}
              <strong>{org.org_name}</strong>, maka dengan ini kami memohon kepada{" "}
              <strong>{targetName}</strong> untuk dapat berkenan memberikan izin peminjaman
              fasilitas sebagaimana terlampir dalam lampiran. Adapun kegiatan tersebut akan
              dilaksanakan pada:
            </>
          }
          closing="Demikian surat permohonan ini kami sampaikan, atas perhatian dan kebijaksanaannya kami ucapkan banyak terima kasih."
        />

        {form.includeFacilityAttachment && (
          <LetterShell paperSize={effectivePaper}>
            <KopSurat
              org={org}
              mode="panitia"
              activityName={form.activityName}
              headerYear={form.headerYear}
            />
            <p className="mb-3 text-[11.5pt]">Fasilitas yang ingin dipinjam :</p>
            <table className="w-full border-collapse border border-black text-[11pt]">
              <thead>
                <tr>
                  <th className="w-12 border border-black py-2 text-center font-normal">No</th>
                  <th className="border border-black py-2 text-center font-normal">Nama</th>
                  <th className="w-40 border border-black py-2 text-center font-normal">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {form.facilityItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="border border-black px-2 py-2 text-center">{idx + 1}.</td>
                    <td className="border border-black px-3 py-2 text-center">{item.name}</td>
                    <td className="border border-black px-2 py-2 text-center">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </LetterShell>
        )}
      </>
    );
  } else if (form.template === "peminjaman_lokasi") {
    let seq = form.startNumber;
    const village = form.villageName || "Desa Bonuo";
    const hamlet = form.hamletName || "Dusun II";
    const showAyahanda =
      form.locationVariant === "ayahanda_desa" || form.locationVariant === "semua_paket";
    const showWarga =
      form.locationVariant === "warga_dan_persetujuan" || form.locationVariant === "semua_paket";
    const showTuanTanah =
      form.locationVariant === "tuan_tanah" || form.locationVariant === "semua_paket";

    content = (
      <>
        {showAyahanda && (
          <StandardLetterPage
            org={org}
            form={form}
            letterNumber={buildLetterNumber({
              sequenceNumber: seq++,
              letterClass: "B",
              activityCode: form.activityCode,
              orgShort: org.org_short,
              isoDate: form.letterDateIso,
            })}
            subject="Permohonan Izin"
            recipientPrefix="Kepada Yth."
            recipientName={`Ayahanda ${village}`}
            body={
              <>
                Sehubungan akan diadakannya kegiatan {form.activityName} oleh{" "}
                <strong>
                  {org.org_name} {org.org_city}
                </strong>{" "}
                periode {form.period}, maka dengan ini kami memohon kepada Ayahanda {village} untuk
                dapat berkenan memberikan izin peminjaman tempat di {village}. Adapun kegiatan
                tersebut InsyaAllah akan dilaksanakan pada:
              </>
            }
            closing="Demikian surat ini kami buat atas perhatian dan respon yang baik, kami ucapkan terima kasih."
          />
        )}

        {showWarga && (
          <>
            <StandardLetterPage
              org={org}
              form={form}
              attachment="1"
              letterNumber={buildLetterNumber({
                sequenceNumber: seq++,
                letterClass: "B",
                activityCode: form.activityCode,
                orgShort: org.org_short,
                isoDate: form.letterDateIso,
              })}
              subject="Permohonan Izin"
              recipientPrefix="Kepada Yth."
              recipientName={`Bapak/Ibu Warga ${village}, ${hamlet}`}
              body={
                <>
                  Sehubungan akan diadakannya kegiatan {form.activityName} oleh{" "}
                  <strong>
                    {org.org_name} {org.org_city}
                  </strong>{" "}
                  periode {form.period}, maka dengan ini kami memohon kepada Bapak/Ibu Warga{" "}
                  {village} untuk dapat berkenan memberikan izin pelaksanaan kegiatan di {village}.
                  Adapun kegiatan tersebut InsyaAllah akan dilaksanakan pada:
                </>
              }
              closing="Demikian surat ini kami buat atas perhatian dan respon yang baik, kami ucapkan terima kasih."
            />

            <LetterShell paperSize={effectivePaper}>
              <KopSurat
                org={org}
                mode="panitia"
                activityName={form.activityName}
                headerYear={form.headerYear}
              />
              <h2 className="mb-3 text-center text-[12.5pt] font-bold">
                LEMBAR PERSETUJUAN WARGA / TETANGGA
              </h2>
              <table className="mb-2.5 text-[11pt]">
                <tbody>
                  <tr>
                    <td className="w-28">Hari/Tanggal</td>
                    <td className="pr-2">:</td>
                    <td>{form.eventDateText}</td>
                  </tr>
                  <tr>
                    <td>Tempat</td>
                    <td className="pr-2">:</td>
                    <td>{form.eventLocation}</td>
                  </tr>
                  <tr>
                    <td>Pukul</td>
                    <td className="pr-2">:</td>
                    <td>{form.eventTime}</td>
                  </tr>
                </tbody>
              </table>
              <p className="mb-3 text-justify indent-10 text-[11pt]">
                Dengan membubuhkan tanda tangan di bawah ini, kami selaku warga/tetangga di sekitar
                lokasi kegiatan menyatakan <strong>TIDAK KEBERATAN</strong> dan{" "}
                <strong>MEMBERIKAN IZIN</strong> atas penyelenggaraan kegiatan tersebut, dengan
                harapan pihak penyelenggara tetap menjaga ketertiban, keamanan, dan kebersihan
                lingkungan.
              </p>
              <table className="w-full border-collapse border border-black text-[10.5pt]">
                <thead>
                  <tr>
                    <th className="w-10 border border-black py-1.5 text-center">No</th>
                    <th className="border border-black py-1.5 text-center">Nama Lengkap</th>
                    <th className="border border-black py-1.5 text-center">Alamat / Blok Rumah</th>
                    <th className="w-36 border border-black py-1.5 text-center">Tanda Tangan</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: Math.min(form.consentRows || 10, 12) }, (_, idx) => (
                    <tr key={idx}>
                      <td className="h-9 border border-black text-center">{idx + 1}.</td>
                      <td className="border border-black" />
                      <td className="border border-black" />
                      <td className="border border-black" />
                    </tr>
                  ))}
                </tbody>
              </table>
            </LetterShell>
          </>
        )}

        {showTuanTanah && (
          <StandardLetterPage
            org={org}
            form={form}
            letterNumber={buildLetterNumber({
              sequenceNumber: seq++,
              letterClass: "B",
              activityCode: form.activityCode,
              orgShort: org.org_short,
              isoDate: form.letterDateIso,
            })}
            subject="Permohonan Izin"
            recipientPrefix="Kepada Yth."
            recipientName="Tuan Tanah"
            signatureMode="ketum_dan_tuan_tanah"
            body={
              <>
                Sehubungan akan diadakannya kegiatan {form.activityName} oleh{" "}
                <strong>
                  {org.org_name} {org.org_city}
                </strong>{" "}
                periode {form.period}, maka dengan ini kami memohon kepada tuan tanah pemilik lahan
                untuk dapat berkenan memberikan izin peminjaman tempat di {village}. Adapun kegiatan
                tersebut InsyaAllah akan dilaksanakan pada:
              </>
            }
            closing="Demikian surat ini kami buat atas perhatian dan respon yang baik, kami ucapkan terima kasih."
          />
        )}
      </>
    );
  } else if (form.template === "amplop_batch") {
    content = (
      <>
        {targetList.map((name, idx) => (
          <LetterShell key={`${name}-${idx}`} paperSize="AMPLOP">
            <KopSurat
              org={org}
              mode="panitia"
              activityName={form.activityName}
              headerYear={form.headerYear}
              compact
            />
            <div className="mt-6 pl-[38%] text-[12.5pt] leading-relaxed">
              <p>Yth.</p>
              <p className="mt-0.5 font-bold">{name}</p>
              <p className="mt-0.5 pl-6">di -</p>
              <p className="mt-0.5 pl-12 underline">Tempat</p>
            </div>
          </LetterShell>
        ))}
      </>
    );
  } else if (form.template === "absensi") {
    const rowsCount = Math.min(form.attendanceRows || 20, 26);
    content = (
      <LetterShell paperSize={effectivePaper}>
        <KopSurat
          org={org}
          mode="peserta"
          activityName={form.activityName}
          headerYear={form.headerYear}
        />
        {form.attendanceMode === "per_materi" ? (
          <table className="mb-2.5 text-[11pt]">
            <tbody>
              <tr>
                <td className="w-24">Materi</td>
                <td className="pr-2">:</td>
                <td>{form.attendanceTopic}</td>
              </tr>
              <tr>
                <td>Pemateri</td>
                <td className="pr-2">:</td>
                <td>{form.attendanceSpeaker}</td>
              </tr>
              <tr>
                <td>Tanggal</td>
                <td className="pr-2">:</td>
                <td>{form.attendanceDateLabel}</td>
              </tr>
            </tbody>
          </table>
        ) : (
          <>
            <h2 className="text-center text-[12.5pt] font-bold underline">
              {form.attendanceMode === "daftar" ? "DAFTAR HADIR" : "ABSENSI PESERTA"}
            </h2>
            <p className="mb-2 mt-1 text-right text-[11pt]">
              Tanggal : {form.attendanceDateLabel}
            </p>
          </>
        )}
        <table className="w-full border-collapse border border-black text-[10.5pt]">
          <thead>
            <tr>
              <th className="w-10 border border-black py-1.5 text-center">No</th>
              <th className="border border-black py-1.5 text-center">Nama</th>
              <th className="border border-black py-1.5 text-center">Alamat</th>
              <th className="w-32 border border-black py-1.5 text-center">No HP/WA</th>
              <th className="w-28 border border-black py-1.5 text-center">Jurusan</th>
              <th className="w-20 border border-black py-1.5 text-center">Ttd</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rowsCount }, (_, idx) => (
              <tr key={idx}>
                <td className="h-6 border border-black text-center text-[10pt]">{idx + 1}</td>
                <td className="border border-black" />
                <td className="border border-black" />
                <td className="border border-black" />
                <td className="border border-black" />
                <td className="border border-black" />
              </tr>
            ))}
          </tbody>
        </table>
      </LetterShell>
    );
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
    content = (
      <LetterShell paperSize={effectivePaper}>
        <KopSurat org={org} mode="pengurus" activityName={form.activityName} />
        <h2 className="mb-4 text-center text-[12.5pt] font-bold underline">FORMULIR PENDAFTARAN</h2>
        <p className="mb-1.5">Saya yang bertanda tangan di bawah ini :</p>
        <table className="mb-4 w-full text-[11.5pt]">
          <tbody>
            {fields.map((label) => (
              <tr key={label}>
                <td className="w-44 py-0.5">{label}</td>
                <td className="py-0.5">:</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mb-2 text-justify indent-10">
          Dengan keterangan di atas, saya bersedia menjadi anggota{" "}
          <strong>
            {org.org_name} {org.org_city}
          </strong>{" "}
          dan siap mengikuti segala bentuk kegiatan yang dilaksanakan organisasi tersebut.
        </p>
        <p className="mb-6 text-justify indent-10">
          Demikian surat ini dibuat dengan sebenarnya dan tanpa adanya paksaan dari pihak-pihak
          tertentu.
        </p>
        <div className="ml-auto w-64 text-center font-bold break-inside-avoid">
          <p>
            {form.letterCity || "Gorontalo"}, &nbsp;&nbsp;&nbsp;&nbsp; {form.monthYearLabel}
          </p>
          <p className="mt-1">Calon Peserta</p>
          <div className="h-16" />
          <p>.......................................</p>
        </div>
      </LetterShell>
    );
  } else if (form.template === "izin_orang_tua") {
    content = (
      <LetterShell paperSize={effectivePaper}>
        <KopSurat org={org} mode="pengurus" activityName={form.activityName} />
        <h2 className="mb-4 text-center text-[12.5pt] font-bold underline">
          SURAT IZIN ORANG TUA/WALI
        </h2>
        <p className="mb-1.5">Saya yang bertanda tangan di bawah ini :</p>
        <table className="mb-3 w-full text-[11.5pt]">
          <tbody>
            {["Nama", "No. Telp", "Alamat"].map((f) => (
              <tr key={f}>
                <td className="w-36 py-0.5">{f}</td>
                <td>:</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mb-1.5">Selaku Orang tua/wali dari Calon Peserta :</p>
        <table className="mb-5 w-full text-[11.5pt]">
          <tbody>
            {["Nama", "Alamat", "Pekerjaan"].map((f) => (
              <tr key={f}>
                <td className="w-36 py-0.5">{f}</td>
                <td>:</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mb-2.5 text-justify indent-10">
          Dengan ini mengetahui, menyetujui dan memberi izin kepada anak kami di atas untuk
          mengikuti kegiatan <strong className="uppercase">{form.activityName}</strong> oleh{" "}
          <strong>
            {org.org_name} {org.org_city}
          </strong>{" "}
          dan akan memberikan dukungan sepenuhnya.
        </p>
        <p className="mb-8 text-justify indent-10">
          Demikian surat izin ini dibuat secara sadar dan sebenarnya tanpa adanya paksaan dari
          pihak-pihak manapun.
        </p>
        <div className="ml-auto w-72 text-center break-inside-avoid">
          <p className="font-bold">
            {form.letterCity || "Gorontalo"}, &nbsp;&nbsp;&nbsp;&nbsp; {form.monthYearLabel}
          </p>
          <p className="mt-1 font-bold">Orang tua/wali</p>
          <div className="my-3 flex items-center justify-start">
            <div className="flex h-14 w-24 items-center justify-center border border-black text-center text-[9.5pt]">
              Materai
              <br />
              10.000
            </div>
          </div>
          <p className="font-bold">.......................................</p>
        </div>
      </LetterShell>
    );
  } else if (form.template === "surat_pernyataan") {
    content = (
      <LetterShell paperSize={effectivePaper}>
        <KopSurat org={org} mode="pengurus" activityName={form.activityName} />
        <h2 className="mb-5 text-center text-[12.5pt] font-bold underline">SURAT PERNYATAAN</h2>
        <p className="mb-2.5">Yang bertanda tangan di bawah ini :</p>
        <table className="mb-5 w-full text-[11.5pt]">
          <tbody>
            <tr>
              <td className="w-32 py-1">Nama</td>
              <td>:</td>
            </tr>
            <tr>
              <td className="py-1">No. Telp</td>
              <td>:</td>
            </tr>
          </tbody>
        </table>
        <p className="mb-3 text-justify indent-10">
          Dengan ini menyatakan siap ditempa menjadi anggota baru{" "}
          <strong>
            {org.org_name} {org.org_city}
          </strong>
          , bersedia mengikuti semua proses, mematuhi setiap peraturan dan menerima sanksi apabila
          melanggar peraturan yang berlaku.
        </p>
        <p className="mb-12 text-justify indent-10">
          Demikian surat ini dibuat secara sadar dan dengan sebenarnya tanpa adanya paksaan dari
          pihak-pihak tertentu.
        </p>
        <div className="ml-auto w-64 text-center font-bold break-inside-avoid">
          <p>
            {form.letterCity || "Gorontalo"}, &nbsp;&nbsp;&nbsp;&nbsp; {form.monthYearLabel}
          </p>
          <p className="mt-1">Calon Peserta</p>
          <div className="h-16" />
          <p>.......................................</p>
        </div>
      </LetterShell>
    );
  } else {
    content = (
      <LetterShell paperSize={effectivePaper}>
        <KopSurat
          org={org}
          mode="panitia"
          activityName={form.activityName}
          headerYear={form.headerYear}
        />
        <h2 className="mb-4 text-center text-[12.5pt] font-bold underline">
          STANDAR OPERASIONAL PROSEDUR (SOP)
        </h2>
        <h3 className="mb-2 font-bold">Standar Operasional Prosedur (SOP) Panitia</h3>
        <ol className="mb-5 space-y-1 pl-6">
          {form.sopPanitia.map((item, idx) => (
            <li key={idx} className="list-none">
              {idx + 1}) &nbsp;{item}
            </li>
          ))}
        </ol>
        <h3 className="mb-2 font-bold">Standar Operasional Prosedur (SOP) Peserta</h3>
        <ol className="space-y-1 pl-6">
          {form.sopPeserta.map((item, idx) => (
            <li key={idx} className="list-none">
              {idx + 1}) &nbsp;{item}
            </li>
          ))}
        </ol>
      </LetterShell>
    );
  }

  return (
    <>
      <PrintPageStyle paperSize={effectivePaper} />
      {content}
    </>
  );
}

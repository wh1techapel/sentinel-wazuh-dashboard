import type { ReactNode } from "react";

import { Callout, DocLink, H2, Status } from "@/components/docs/primitives";
import type { Status as StatusKind } from "@/content";
import { documentedBuild } from "@/content/docs/nav";

type Row = [item: string, status: StatusKind, note: ReactNode];

const rows: Row[] = [
  ["Overview, Security alerts, Penyerang, MITRE ATT&CK, Agents, Laporan, Pengaturan", "available", <>Ada di build {documentedBuild.version}, berjalan di lab. Dibangun pemasang dari repositori publik.</>],
  ["Dashboard satu halaman (peta, tabel alert, JAGAD, mode demo)", "available", <>Repositori publik, commit {documentedBuild.upstreamCommit}.</>],
  ["Panel analisis JAGAD berbasis aturan", "available", <>Berbasis aturan; lihat <DocLink to="jagad">keterbatasannya</DocLink>.</>],
  ["Ekspor CSV dan laporan cetak / PDF", "available", <>Halaman Laporan.</>],
  ["Menjalankan dari kode sumber", "available", <>Server pengembangan; lihat <DocLink to="installation" hash="from-source">Pemasangan</DocLink>.</>],
  ["Pemasangan dengan container dan HTTPS", "labTested", <>Berjalan berdampingan dengan Wazuh {documentedBuild.wazuh} di Docker. Berkas build ada di repositori publik (<code>installer/payload</code>).</>],
  ["Respons terhadap ancaman", "planned", <>Akan disediakan oleh active response Wazuh, bukan oleh SENTINEL. Tidak diaktifkan di stack lab saat ini.</>],
  [
    "Pemasang setup.sh",
    "labTested",
    <>
      Divalidasi di server uji sekali pakai (host bersih, terpasang sebagian, sudah terpasang, dan berkonflik).
      Ada di repositori publik pada <code>installer/</code>; belum pernah dijalankan di server produksi. Lihat{" "}
      <DocLink to="setup-script">Memasang dengan setup.sh</DocLink>.
    </>,
  ],
];

const gaps: [string, string][] = [
  ["Status koneksi agent", "Halaman Agents hanya menampilkan aktivitas alert, bukan apakah agent sedang terhubung."],
  ["Riwayat alert", "Hanya alerts.json saat ini yang dibaca; arsip hasil rotasi Wazuh tidak dibaca."],
  ["Akun pengguna", "Satu akun administrator yang dipakai bersama; tanpa peran, tanpa audit per pengguna."],
  ["Bahasa antarmuka", "Hanya label berbahasa Indonesia; tidak ada pilihan untuk mengganti bahasa."],
  ["Deteksi layanan", "Ditebak dari deskripsi rule; banyak rule web menampilkan OTHER."],
];

export default function ReleaseStatus() {
  return (
    <>
      <p>
        SENTINEL masih dalam tahap awal pengembangan dan telah divalidasi di lingkungan laboratorium, bukan di
        lingkungan produksi. Halaman ini memisahkan apa yang sudah tersedia, apa yang baru diuji di lab, dan apa yang
        masih direncanakan.
      </p>

      <H2 id="component-status">Komponen</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Komponen</th>
              <th scope="col">Status</th>
              <th scope="col">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([item, status, note]) => (
              <tr key={item}>
                <td>{item}</td>
                <td><Status status={status} /></td>
                <td>{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2 id="known-limitations">Keterbatasan yang diketahui</H2>
      <p>Keterbatasan berikut adalah sifat build saat ini dan dijelaskan di halaman yang terkait:</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col">Keterbatasan</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map(([area, text]) => (
              <tr key={area}>
                <td>{area}</td>
                <td>{text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Callout tone="status" title="Tidak ada tanggal">
        Kami tidak mengumumkan tanggal untuk item yang masih dalam pengembangan. Item tersebut dirilis setelah diuji
        di luar laboratorium kami.
      </Callout>
    </>
  );
}

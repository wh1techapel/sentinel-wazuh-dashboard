import React from 'react';
import { Notice } from './ui';
import { fmtDateTime, fmtNumber } from '../utils/format';

/* Hal yang harus jujur disampaikan tentang data yang sedang tampil: apakah benar-benar mencakup seluruh
   rentang waktu (dan kalau tidak, kenapa), apakah ada alert berulang yang diringkas backend, dan apakah ada
   event uji sistem yang tidak dihitung sebagai serangan. */
function coverageText(meta) {
  const c = meta.coverage;
  const from = c.from ? <strong>{fmtDateTime(c.from)}</strong> : null;
  switch (c.reason) {
    case 'file-start':
      return from
        ? <><strong>Data tidak mencakup {meta.window_hours} jam penuh.</strong> alerts.json baru dimulai {from}: Wazuh
            memutarnya tiap 00:00 UTC (07:00 WIB) dan menyimpan hari sebelumnya di arsip harian, yang tidak dibaca SENTINEL.</>
        : <><strong>alerts.json belum berisi alert.</strong> Wazuh memutarnya tiap 00:00 UTC; alert sebelumnya ada di arsip harian.</>;
    case 'unreadable':
      return <><strong>alerts.json tidak bisa dibaca backend.</strong> Data di layar kosong karena sumbernya tidak terjangkau, bukan karena tidak ada serangan.</>;
    default:
      return <><strong>Data tidak lengkap.</strong> Hanya memuat alert sejak {from || 'waktu yang tidak diketahui'},
        bukan seluruh {meta.window_hours} jam. Naikkan batas alert di Pengaturan.</>;
  }
}

export default function DataNotice({ meta }) {
  if (!meta) return null;
  const partial = meta.coverage && !meta.coverage.complete;
  const rolled = meta.rolled_up || 0;
  const top = meta.rollups?.[0];
  const synthetic = meta.synthetic || 0;
  if (!partial && !rolled && !synthetic) return null;
  return (
    <>
      {partial && (
        <Notice tone="warn" icon="alert">{coverageText(meta)}</Notice>
      )}
      {rolled > 0 && top && (
        <Notice>
          <strong>{fmtNumber(rolled)} alert berulang diringkas</strong> agar tidak menggusur alert lain, dan tetap
          dihitung di Total alert. Terbanyak: {fmtNumber(top.hidden)} kali &ldquo;{top.rule_description}&rdquo; dari {top.agent_name} (aturan {top.rule_id}).
        </Notice>
      )}
      {synthetic > 0 && (
        <Notice>
          <strong>{fmtNumber(synthetic)} event uji sistem</strong> (stack-verify, sumber 203.0.113.99) tampil di Security alerts dengan
          label &ldquo;uji sistem&rdquo;, tetapi tidak dihitung sebagai serangan.
        </Notice>
      )}
    </>
  );
}

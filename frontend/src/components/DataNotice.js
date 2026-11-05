import React from 'react';
import { Notice } from './ui';
import { fmtDateTime, fmtNumber } from '../utils/format';

/* Dua hal yang harus jujur disampaikan: apakah data ini benar-benar mencakup seluruh
   rentang waktu, dan apakah ada alert berulang yang diringkas backend. */
export default function DataNotice({ meta }) {
  if (!meta) return null;
  const partial = meta.coverage && !meta.coverage.complete;
  const rolled = meta.rolled_up || 0;
  const top = meta.rollups?.[0];
  if (!partial && !rolled) return null;
  return (
    <>
      {partial && (
        <Notice tone="warn" icon="alert">
          <strong>Data tidak lengkap.</strong> Hanya memuat alert sejak <strong>{fmtDateTime(meta.coverage.from)}</strong>,
          bukan seluruh {meta.window_hours} jam. Naikkan batas alert di Pengaturan.
        </Notice>
      )}
      {rolled > 0 && top && (
        <Notice>
          <strong>{fmtNumber(rolled)} alert berulang diringkas</strong> agar tidak menggusur alert lain, dan tetap
          dihitung di Total alert. Terbanyak: {fmtNumber(top.hidden)} kali &ldquo;{top.rule_description}&rdquo; dari {top.agent_name} (aturan {top.rule_id}).
        </Notice>
      )}
    </>
  );
}

/* Skenario lab IoT Shield. Backend memberi `alert.scenario` dari rule ID Wazuh (lib/scenarios.js); di sini
   hanya ringkasan dan teks tampilan. SENTINEL tidak mendeteksi: kartu skenario hanya menghitung alert yang
   benar-benar ditulis Wazuh, dan berkata jujur bila belum ada. */

export const SCENARIO_ORDER = ['S1', 'S3', 'S4', 'S6'];

// Label tetap agar kartu tetap bisa menjelaskan skenario saat belum ada alert sama sekali.
export const SCENARIO_INFO = {
  S1: { name: 'SSH Brute Force', rules: '100250, 100251 (juga 5712/5763/5720 bawaan)', source: 'Log sshd perangkat' },
  S3: { name: 'Port Scanning', rules: '100260', source: 'Log firewall MikroTik' },
  S4: { name: 'MQTT Connection Flood', rules: '100271, 100272, 100273', source: 'Log broker Mosquitto (Pi)' },
  S6: { name: 'ICMP Flood', rules: '100280', source: 'Log firewall MikroTik' },
};

const ts = (a) => new Date(a.timestamp).getTime() || 0;

export function summarizeScenarios(alerts) {
  const out = {};
  for (const code of SCENARIO_ORDER) out[code] = { code, count: 0, last: null, maxLevel: 0, sources: new Set(), targets: new Set() };
  for (const a of alerts) {
    const code = a.scenario?.code;
    if (!code || !out[code] || a.synthetic) continue;
    const s = out[code];
    s.count += 1;
    s.maxLevel = Math.max(s.maxLevel, a.rule_level || 0);
    if (a.has_source_ip !== false) s.sources.add(a.source_ip);
    const dst = destinationText(a);
    if (dst.known) s.targets.add(dst.short);
    if (!s.last || ts(a) > ts(s.last)) s.last = a;
  }
  return out;
}

/* Tujuan serangan sebagaimana terbukti di data. Tidak pernah mengarang alamat:
   - 'log'   alamat tujuan tertulis di baris log (MikroTik, firewall);
   - 'agent' event dari log perangkat itu sendiri (sshd Pi, Mosquitto), jadi tujuannya mesin agent pelapor;
   - 'demo'  data contoh mode demo, alamat dokumentasi RFC 5737;
   - lainnya: "Tidak diketahui", ditambah nama host pencatat bila ada di log. */
export function destinationText(a) {
  const port = a.destination_port ? `:${a.destination_port}` : '';
  if (a.destination_ip && a.destination_source === 'log') {
    return { known: true, short: a.destination_ip, main: `${a.destination_ip}${port}`, note: 'tercatat di log' };
  }
  if (a.destination_ip && a.destination_source === 'agent') {
    return {
      known: true,
      short: a.destination_ip,
      main: `${a.destination_ip}${port}${a.destination_host ? ` · ${a.destination_host}` : ''}`,
      note: 'IP agent pelapor (log berasal dari perangkat ini)',
    };
  }
  if (a.destination_ip && a.destination_source === 'demo') {
    return { known: true, short: a.destination_ip, main: a.destination_ip, note: 'data demo, alamat dokumentasi' };
  }
  if (a.destination_ip) {
    return { known: true, short: a.destination_ip, main: `${a.destination_ip}${port}`, note: '' };
  }
  return {
    known: false,
    short: null,
    main: 'Tidak diketahui',
    note: a.destination_host ? `log tidak memuat IP tujuan; dicatat oleh host ${a.destination_host}` : 'log tidak memuat IP tujuan',
  };
}

/* Agent pelapor. Agent 000 adalah manager Wazuh di container; namanya hostname container, jadi diberi
   keterangan agar tidak dibaca sebagai mesin yang diserang. */
export function agentText(a) {
  if (!a.agent_name) return '-';
  if (a.agent_is_manager || a.agent_id === '000') return `Manager Wazuh (#000, membaca log Mini PC & MikroTik)`;
  return `${a.agent_name} (#${a.agent_id}${a.agent_ip && a.agent_ip !== 'any' ? `, ${a.agent_ip}` : ''})`;
}

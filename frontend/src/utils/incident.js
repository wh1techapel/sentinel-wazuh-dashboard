/* Laporan insiden (ADR-14) disusun di browser dari kasus beserta salinan alertnya. Tidak membaca data Wazuh langsung,
   jadi laporan tetap utuh setelah alerts.json dirotasi (ADR-08, ADR-16). */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Lokasi arsip harian Wazuh untuk alert pada tanggal itu (UTC): logs/alerts/<tahun>/<Bln>/ossec-alerts-<tgl>.json.gz.
export function wazuhArchiveHint(ts) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return null;
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `logs/alerts/${d.getUTCFullYear()}/${MONTHS[d.getUTCMonth()]}/ossec-alerts-${day}.json.gz`;
}

// Akun yang dicoba atau dipakai, dari baris log sshd/sudo/PAM yang umum.
const ACCOUNT_PATTERNS = [
  /Invalid user (\S+) from/,
  /Failed (?:password|publickey) for (?:invalid user )?(\S+) from/,
  /Accepted \S+ for (\S+) from/,
  /sudo: +(\S+) : /,
];
// Berkas yang disebut di event integritas (FIM) atau perintah sudo.
const FILE_PATTERNS = [/File '([^']+)'/, /COMMAND=\S*\s+(\/\S+)/];
const USERNAME_OK = /^[A-Za-z0-9._-]{1,32}$/;

// Nilai unik yang cocok dengan salah satu pola, dari satu baris log.
function extract(log, patterns) {
  const out = new Set();
  if (typeof log !== 'string') return [];
  for (const re of patterns) {
    const m = log.match(re);
    if (m && m[1]) out.add(m[1]);
  }
  return [...out];
}

function addCount(map, key, extra = {}) {
  if (!key) return;
  const row = map.get(key) || { key, count: 0, ...extra };
  row.count += 1;
  map.set(key, row);
}

const byCountDesc = (a, b) => b.count - a.count || String(a.key).localeCompare(String(b.key));

export function buildIncident(c) {
  const evidence = (c.evidence || []).filter((e) => e && e.alert);
  const times = evidence.map((e) => Date.parse(e.alert.timestamp)).filter(Number.isFinite);
  const sources = new Map();
  const targets = new Map();
  const techniques = new Map();
  const tactics = new Map();
  const rules = new Map();
  const accounts = new Map();
  const files = new Map();
  let maxLevel = 0;

  for (const { alert: a } of evidence) {
    if (a.has_source_ip !== false && a.source_ip) {
      addCount(sources, a.source_ip, { external: !!a.has_external_ip, country: a.source_country || null, city: a.source_city || null });
    }
    const target = a.destination_host || a.agent_name || null;
    if (target) addCount(targets, target, { ip: a.destination_ip || a.agent_ip || null });
    (a.mitre_id || []).forEach((id, i) => addCount(techniques, id, { name: (a.mitre_technique || [])[i] || id }));
    if (!(a.mitre_id || []).length) (a.mitre_technique || []).forEach((t) => addCount(techniques, t, { name: t }));
    (a.mitre_tactic || []).forEach((t) => addCount(tactics, t));
    if (a.rule_id) addCount(rules, a.rule_id, { description: a.rule_description || '', level: a.rule_level ?? 0 });
    const logs = [a.full_log, ...(a.correlation?.previous_output ? a.correlation.previous_output.split('\n') : [])];
    for (const line of logs) {
      extract(line, ACCOUNT_PATTERNS).filter((u) => USERNAME_OK.test(u)).forEach((u) => addCount(accounts, u));
      extract(line, FILE_PATTERNS).forEach((f) => addCount(files, f));
    }
    maxLevel = Math.max(maxLevel, Number(a.rule_level) || 0);
  }

  // Linimasa: kejadian (alert) menurut waktu kejadian, langkah analis (catatan) menurut waktu ditulis.
  const timeline = [
    ...evidence.map((e) => ({ kind: 'alert', at: e.alert.timestamp, evidence: e })),
    ...(c.notes || []).map((n) => ({ kind: 'note', at: n.created_at, note: n })),
  ].sort((x, y) => (Date.parse(x.at) || 0) - (Date.parse(y.at) || 0));

  return {
    first: times.length ? new Date(Math.min(...times)).toISOString() : null,
    last: times.length ? new Date(Math.max(...times)).toISOString() : null,
    count: evidence.length,
    maxLevel,
    sources: [...sources.values()].sort(byCountDesc),
    targets: [...targets.values()].sort(byCountDesc),
    techniques: [...techniques.values()].sort(byCountDesc),
    tactics: [...tactics.values()].sort(byCountDesc),
    // Rule paling sering lebih dulu; bila sama, level tertinggi (yang paling menentukan severity) lebih dulu.
    rules: [...rules.values()].sort((a, b) => b.count - a.count || b.level - a.level),
    accounts: [...accounts.values()].sort(byCountDesc),
    files: [...files.values()].sort(byCountDesc),
    timeline,
  };
}

/* Kelengkapan laporan: daftar periksa seperti QA laporan di SOC, bukan skor. */
export function reportChecklist(c) {
  const filled = (s) => typeof s === 'string' && s.trim().length > 0;
  return [
    { id: 'evidence', label: 'Minimal satu bukti dari alert Wazuh', ok: (c.evidence || []).length > 0 },
    { id: 'notes', label: 'Langkah investigasi dicatat', ok: (c.notes || []).length > 0 },
    { id: 'category', label: 'Kategori insiden ditentukan', ok: !!c.category },
    { id: 'severity', label: 'Severity menurut analisis ditentukan', ok: !!c.severity },
    { id: 'verdict', label: 'Penilaian (true/false positive) ditentukan', ok: !!c.verdict && c.verdict !== 'undetermined' },
    { id: 'summary', label: 'Ringkasan insiden ditulis', ok: filled(c.summary) },
    { id: 'impact', label: 'Dampak dan cakupan ditulis', ok: filled(c.impact) },
    { id: 'recommendation', label: 'Rekomendasi respons ditulis', ok: filled(c.recommendation) },
  ];
}

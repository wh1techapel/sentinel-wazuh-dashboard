'use strict';
// Skenario IoT Shield, tujuan serangan, event sintetis, duplikasi, dan cakupan data.
// Opsional: IOTSHIELD_RULES=<iotshield_rules.xml> membandingkan ambang dengan aturan Wazuh, dan
// SANDBOX_ALERTS=<alerts.jsonl> menguji alert asli yang ditulis analysisd di manager sekali pakai.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createAlertsService } = require('../lib/alertsService');
const { RULES, scenarioOf } = require('../lib/scenarios');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-scn-'));
const target = { lat: -7.4, lon: 109.2, city: 'Purwokerto', country: 'Indonesia' };
const CONTAINER_IP = '172.30.10.2';
const NOW = Date.now();
const iso = (minAgo) => new Date(NOW - minAgo * 60000).toISOString().replace('Z', '+0000');
let n = 0;
const MGR = { id: '000', name: 'wazuh.manager' };
const PI = { id: '001', name: 'raspi-01', ip: '10.10.20.10' };
const alert = (minAgo, rule, agent, extra = {}) => ({ timestamp: iso(minAgo), rule, agent, id: `t.${n++}`, full_log: 'log', ...extra });
const write = (rows) => {
  const file = path.join(dir, `a${n++}.json`);
  fs.writeFileSync(file, rows.map((r) => (typeof r === 'string' ? r : JSON.stringify(r))).join('\n') + '\n');
  return file;
};
const service = (file) => createAlertsService({ alertsPath: file, serverIp: CONTAINER_IP, target, clientKeysPath: '/nonexistent' });
const get = async (rows, opts = {}) => service(write(rows)).getAlerts({ hours: 24, limit: 500, ...opts });

const R = (id, level, description, frequency) => ({ id, level, description, ...(frequency ? { frequency } : {}) });
const S3_LINE = '2026-11-06T09:03:00.000000+00:00 mikrotik mikrotik-fw: firewall,info IOTS-SCAN forward: in:vlan99 out:vlan20, src-mac 00:0c:29:aa:bb:cc, proto TCP (SYN), 10.10.99.253:50034->10.10.20.10:34, len 60';

test('every IoT Shield rule maps to its scenario, built-in brute force rules to S1', () => {
  const expected = { 100250: 'S1', 100251: 'S1', 100260: 'S3', 100271: 'S4', 100272: 'S4', 100273: 'S4', 100280: 'S6', 5712: 'S1', 5763: 'S1', 5720: 'S1' };
  for (const [id, code] of Object.entries(expected)) assert.strictEqual(scenarioOf(id)?.code, code, id);
  assert.strictEqual(scenarioOf('5712').rule_kind, 'bawaan');
  assert.strictEqual(scenarioOf('100260').rule_kind, 'iotshield');
  // Satu kegagalan login, baris penghitung, dan aturan lain bukan alert skenario.
  for (const id of ['5710', '5760', '100261', '100270', '100281', '40704', '100311']) assert.strictEqual(scenarioOf(id), null, id);
});

test('scenario alerts carry threat, reason, service and an honest destination', async () => {
  const { alerts } = await get([
    alert(1, R('100260', 10, 'IoT Shield S3: port scan dari 10.10.99.253', 15), MGR, {
      location: '/host/var/log/iotshield/mikrotik.log', full_log: S3_LINE, previous_output: `${S3_LINE}\n${S3_LINE}`,
      data: { srcip: '10.10.99.253', srcport: '50034', dstip: '10.10.20.10', dstport: '34', protocol: 'TCP', action: 'SCAN' },
    }),
    alert(2, R('100251', 12, 'IoT Shield S1: SSH brute force dari segmen penyerang', 8), PI, {
      location: 'journald', predecoder: { hostname: 'iotshield-pi', program_name: 'sshd' }, data: { srcip: '10.10.99.253', srcport: '40007' },
    }),
    alert(3, R('100272', 12, 'IoT Shield S4: MQTT connection flood dari segmen penyerang', 10), PI, {
      location: '/var/log/mosquitto/mosquitto.log', data: { srcip: '10.10.99.253', srcport: '51009', dstport: '1883' },
    }),
    alert(4, R('100251', 12, 'IoT Shield S1: SSH brute force dari segmen penyerang', 8), MGR, {
      location: '/host/var/log/auth.log', data: { srcip: '10.10.99.252' },
      full_log: '2026-11-06T09:02:07.123456+00:00 iotshield-soc sshd[7007]: Failed password for invalid user admin7 from 10.10.99.252 port 42007 ssh2',
    }),
    alert(5, R('100280', 10, 'IoT Shield S6: ICMP flood dari 10.10.99.253', 10), MGR, {
      location: '/host/var/log/iotshield/mikrotik.log', data: { srcip: '10.10.99.253', dstip: '10.10.20.10', protocol: 'ICMP', action: 'ICMP' },
    }),
  ]);
  const by = (rid, agent) => alerts.find((a) => a.rule_id === rid && a.agent_id === agent);

  const s3 = by('100260', '000');
  assert.strictEqual(s3.scenario.code, 'S3');
  assert.match(s3.scenario.reason, /15 SYN/);
  assert.strictEqual(s3.service, 'SCAN');
  assert.deepStrictEqual([s3.destination_ip, s3.destination_source, s3.destination_port], ['10.10.20.10', 'log', 34]);
  assert.strictEqual(s3.correlation.frequency, 15);
  assert.strictEqual(s3.correlation.evidence_lines, 3);
  assert.strictEqual(s3.correlation.truncated, true);
  assert.strictEqual(s3.log_host, 'mikrotik');

  const s1pi = by('100251', '001');
  assert.deepStrictEqual([s1pi.destination_ip, s1pi.destination_source, s1pi.destination_host], ['10.10.20.10', 'agent', 'raspi-01']);
  assert.strictEqual(s1pi.service, 'SSH');
  assert.strictEqual(s1pi.port, 22);

  const s4 = by('100272', '001');
  assert.deepStrictEqual([s4.scenario.code, s4.destination_ip, s4.destination_port, s4.service], ['S4', '10.10.20.10', 1883, 'MQTT']);

  // Brute force ke Mini PC: log tidak memuat IP tujuan. Tujuan tidak diketahui, tetapi host pencatat dari log
  // (iotshield-soc) diketahui. Nama agent 000 (hostname container manager) tidak dipakai sebagai tujuan.
  const s1soc = by('100251', '000');
  assert.deepStrictEqual([s1soc.destination_ip, s1soc.destination_source, s1soc.destination_host], [null, null, 'iotshield-soc']);
  assert.strictEqual(s1soc.agent_is_manager, true);

  const s6 = by('100280', '000');
  assert.deepStrictEqual([s6.scenario.code, s6.destination_ip, s6.service, s6.protocol], ['S6', '10.10.20.10', 'ICMP', 'ICMP']);

  assert.ok(alerts.every((a) => a.destination_ip !== CONTAINER_IP && a.destination_host !== 'wazuh.manager'));
});

test('stack-verify test events are flagged synthetic, real API events are not', async () => {
  const sv = alert(1, R('5710', 5, 'sshd: Attempt to login using a non-existent user'), MGR, {
    location: 'API-Webhook', data: { srcip: '203.0.113.99' },
    full_log: 'Nov  6 08:00:00 iotshield-soc sshd[1]: Invalid user stack-verify-1762416000 from 203.0.113.99 port 4444',
  });
  const other = alert(2, R('5710', 5, 'sshd: Attempt to login using a non-existent user'), MGR, { location: 'API-Webhook', data: { srcip: '198.51.100.7' }, full_log: 'Invalid user x from 198.51.100.7' });
  const { alerts, meta } = await get([sv, other]);
  assert.strictEqual(alerts.find((a) => a.source_ip === '203.0.113.99').synthetic, true);
  assert.strictEqual(alerts.find((a) => a.source_ip === '198.51.100.7').synthetic, false);
  assert.strictEqual(meta.synthetic, 1);
});

test('a repeated line is shown once; ids without a Wazuh id stay the same across polls', async () => {
  const a = alert(1, R('100260', 10, 'IoT Shield S3: port scan'), MGR, { data: { srcip: '10.10.99.253', dstip: '10.10.20.10' } });
  const noId = { ...alert(2, R('5710', 5, 'sshd: x'), PI, { data: { srcip: '10.10.99.9' } }) };
  delete noId.id;
  const file = write([a, a, noId]);
  const first = await service(file).getAlerts({ hours: 24, limit: 500 });
  assert.strictEqual(first.alerts.length, 2);
  assert.strictEqual(first.meta.read.duplicates, 1);
  // Polling berikutnya setelah alerts.json bertambah: ID lama tidak berubah, tidak ada yang ganda.
  fs.appendFileSync(file, JSON.stringify(alert(0.5, R('100280', 10, 'IoT Shield S6'), MGR, { data: { srcip: '10.10.99.253' } })) + '\n');
  const second = await service(file).getAlerts({ hours: 24, limit: 500 });
  const ids = second.alerts.map((x) => x.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const x of first.alerts) assert.ok(ids.includes(x.id), `id ${x.id} stabil`);
  assert.match(first.alerts.find((x) => x.rule_id === '5710').id, /^h-[0-9a-f]{16}$/);
});

test('coverage says when alerts.json starts later than the window (daily rotation)', async () => {
  const late = await get([alert(120, R('5710', 5, 'x'), PI, { data: { srcip: '10.10.99.9' } }), alert(1, R('5710', 5, 'x'), PI, { data: { srcip: '10.10.99.9' } })]);
  assert.strictEqual(late.meta.coverage.complete, false);
  assert.strictEqual(late.meta.coverage.reason, 'file-start');
  assert.ok(Math.abs(Date.parse(late.meta.coverage.from) - (NOW - 120 * 60000)) < 2000);
  const full = await get([alert(30 * 60, R('5710', 5, 'x'), PI, { data: { srcip: '10.10.99.9' } }), alert(1, R('5710', 5, 'x'), PI, { data: { srcip: '10.10.99.9' } })]);
  assert.strictEqual(full.meta.coverage.complete, true);
  const missing = await service(path.join(dir, 'nope.json')).getAlerts({ hours: 24, limit: 10 });
  assert.deepStrictEqual([missing.meta.coverage.complete, missing.meta.coverage.reason], [false, 'unreadable']);
  assert.ok(full.meta.file && full.meta.file.size > 0 && full.meta.generated_at);
});

test('thresholds in SENTINEL match iotshield_rules.xml', { skip: !process.env.IOTSHIELD_RULES }, () => {
  const xml = fs.readFileSync(process.env.IOTSHIELD_RULES, 'utf8');
  const rules = {};
  for (const m of xml.matchAll(/<rule id="(\d+)"([^>]*)>([\s\S]*?)<\/rule>/g)) {
    const attr = (k) => (m[2].match(new RegExp(`${k}="(\\d+)"`)) || [])[1];
    const parent = (m[3].match(/<if_sid>\s*(\d+)/) || [])[1];
    rules[m[1]] = { frequency: Number(attr('frequency')) || null, timeframe: Number(attr('timeframe')) || null, parent };
  }
  // Aturan anak (mis. 100272 dari 100271) mewarisi ambang induknya. Induk bawaan Wazuh (5712/5763) = 8 dalam 120 detik.
  const BUILTIN = { 5712: { frequency: 8, timeframe: 120 }, 5763: { frequency: 8, timeframe: 120 } };
  const effective = (id) => {
    const r = rules[id];
    if (r.frequency) return r;
    return rules[r.parent] ? effective(r.parent) : BUILTIN[r.parent];
  };
  const custom = Object.entries(RULES).filter(([, v]) => v.kind === 'iotshield');
  assert.ok(custom.length >= 7);
  for (const [id, v] of custom) {
    assert.ok(rules[id], `aturan ${id} ada di XML`);
    const e = effective(id);
    assert.deepStrictEqual([e.frequency, e.timeframe], [v.frequency, v.timeframe], `ambang ${id}`);
  }
});

test('real alerts written by Wazuh analysisd (sandbox) come through correctly', { skip: !process.env.SANDBOX_ALERTS }, async () => {
  const lines = fs.readFileSync(process.env.SANDBOX_ALERTS, 'utf8').split('\n').filter(Boolean)
    .map((l) => JSON.parse(l)).map((a) => ({ ...a, timestamp: iso(5) })); // waktu digeser ke dalam jendela 24 jam
  const { alerts } = await get(lines, { limit: 5000 });
  const kali = alerts.filter((a) => a.source_ip === '10.10.99.253' && a.scenario);
  const codes = [...new Set(kali.map((a) => a.scenario.code))].sort();
  assert.deepStrictEqual(codes, ['S1', 'S3', 'S4', 'S6']);
  for (const a of kali) {
    assert.strictEqual(a.destination_ip, '10.10.20.10', `${a.rule_id} tujuan`);
    assert.ok(a.correlation && a.correlation.previous_output, `${a.rule_id} bukti log`);
    assert.ok(a.rule_level >= 10);
  }
  const soc = alerts.find((a) => a.source_ip === '10.10.99.252' && a.scenario);
  assert.deepStrictEqual([soc.scenario.code, soc.destination_ip, soc.destination_host], ['S1', null, 'iotshield-soc']);
  const esp = alerts.find((a) => a.source_ip === '10.10.30.10' && a.scenario);
  assert.deepStrictEqual([esp.rule_id, esp.rule_level, esp.scenario.code], ['100273', 6, 'S4']);
  // Satu kegagalan login tetap alert biasa, bukan skenario.
  assert.ok(alerts.some((a) => a.source_ip === '10.10.99.201' && a.rule_id === '5760' && a.scenario === null));
  assert.ok(alerts.every((a) => a.destination_ip !== CONTAINER_IP));
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

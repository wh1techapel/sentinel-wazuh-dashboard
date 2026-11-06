'use strict';

// Skenario lab IoT Shield, dikenali dari rule ID Wazuh. SENTINEL tidak mendeteksi apa pun sendiri: tabel ini
// hanya memberi nama dan alasan pada alert yang sudah ditulis Wazuh ke alerts.json.
//
// Ambang di `reason` harus sama dengan iotshield_rules.xml (kit ~/sentinel-migration/detection). Tes
// backend membandingkan keduanya bila berkas aturan tersedia.
const SCENARIOS = {
  S1: {
    code: 'S1',
    name: 'SSH Brute Force',
    threat: 'Brute force kredensial SSH',
    log_source: 'Log sshd perangkat (journald Raspberry Pi atau auth.log Mini PC)',
  },
  S3: {
    code: 'S3',
    name: 'Port Scanning',
    threat: 'Pemindaian port (reconnaissance)',
    log_source: 'Log firewall MikroTik (SYN baru dari VLAN 99)',
  },
  S4: {
    code: 'S4',
    name: 'MQTT Connection Flood',
    threat: 'Banjir koneksi ke broker MQTT',
    log_source: 'Log broker Mosquitto di Raspberry Pi',
  },
  S6: {
    code: 'S6',
    name: 'ICMP Flood',
    threat: 'Banjir ping (ICMP echo-request)',
    log_source: 'Log firewall MikroTik (ping di atas 20 paket/detik)',
  },
};

// rule ID -> skenario. `kind`: 'iotshield' = aturan kustom IoT Shield, 'bawaan' = aturan bawaan Wazuh yang
// mendeteksi pola yang sama (alert lama sebelum aturan kustom dipasang). Frekuensi dan jendela waktu disalin
// dari definisi aturan, karena alerts.json hanya memuat `frequency`, tidak memuat `timeframe`.
const RULES = {
  100250: { scenario: 'S1', kind: 'iotshield', frequency: 8, timeframe: 120, reason: '8 kegagalan login SSH atau lebih dari IP yang sama dalam 120 detik (korelasi aturan Wazuh 5712/5763/5720)' },
  100251: { scenario: 'S1', kind: 'iotshield', frequency: 8, timeframe: 120, reason: '8 kegagalan login SSH atau lebih dalam 120 detik dari segmen penyerang VLAN 99 (10.10.99.0/24)' },
  5712: { scenario: 'S1', kind: 'bawaan', frequency: 8, timeframe: 120, reason: '8 percobaan login dengan user yang tidak ada dari IP yang sama dalam 120 detik' },
  5763: { scenario: 'S1', kind: 'bawaan', frequency: 8, timeframe: 120, reason: '8 kegagalan password dari IP yang sama dalam 120 detik' },
  5720: { scenario: 'S1', kind: 'bawaan', frequency: 8, timeframe: null, reason: '8 kegagalan autentikasi sshd dari IP yang sama' },
  100260: { scenario: 'S3', kind: 'iotshield', frequency: 15, timeframe: 20, reason: '15 SYN atau lebih ke port tujuan berbeda dari satu IP dalam 20 detik, dicatat MikroTik (port layanan lab tidak dihitung)' },
  100271: { scenario: 'S4', kind: 'iotshield', frequency: 10, timeframe: 30, reason: '10 koneksi MQTT baru atau lebih dari satu IP dalam 30 detik, tercatat di log Mosquitto' },
  100272: { scenario: 'S4', kind: 'iotshield', frequency: 10, timeframe: 30, reason: '10 koneksi MQTT baru atau lebih dalam 30 detik dari segmen penyerang VLAN 99' },
  100273: { scenario: 'S4', kind: 'iotshield', frequency: 10, timeframe: 30, reason: '10 koneksi MQTT baru atau lebih dalam 30 detik dari VLAN IoT; kemungkinan perangkat sah yang reconnect berulang' },
  100280: { scenario: 'S6', kind: 'iotshield', frequency: 10, timeframe: 10, reason: 'Ping di atas 20 paket/detik dari satu IP tercatat MikroTik 10 kali atau lebih dalam 10 detik' },
};

function scenarioOf(ruleId) {
  const r = RULES[ruleId];
  if (!r) return null;
  const s = SCENARIOS[r.scenario];
  return {
    code: s.code,
    name: s.name,
    threat: s.threat,
    log_source: s.log_source,
    reason: r.reason,
    rule_kind: r.kind,
  };
}

module.exports = { SCENARIOS, RULES, scenarioOf };

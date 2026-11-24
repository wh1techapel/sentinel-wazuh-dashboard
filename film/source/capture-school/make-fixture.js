'use strict';
// Fixture alert DEMONSTRASI untuk teaser SENTINEL for School. Alurnya sama dengan fixture stack uji Academy
// (~/sentinel-academy/.../academy/test-stack/make-fixture.js): brute force SSH ke host lab, login berhasil, sudo, perubahan
// /etc/passwd, lalu pemindaian web. Rule dan deskripsi = rule bawaan Wazuh. Perbedaan: cap waktu di full_log dihitung dari
// cap waktu alert yang sama (WIB, zona waktu host lab), supaya teks log dan kolom TIME di UI konsisten di layar.
// Alamat: rentang privat lab dan RFC 5737 (dokumentasi). Juga menulis lines.json (baris log persis) untuk tipografi video.
//   node make-fixture.js <folder-keluaran>
const fs = require('node:fs');
const path = require('node:path');

const out = process.argv[2] || path.join(__dirname, 'fixture');
fs.mkdirSync(out, { recursive: true });

const NOW = Date.now();
const at = (minAgo) => NOW - minAgo * 60000;
const iso = (ms) => new Date(ms).toISOString().replace('Z', '+0000');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const p2 = (n) => String(n).padStart(2, '0');
// syslog lokal host lab (WIB = UTC+7), format "Nov 12 22:27:01"
const syslog = (ms) => {
  const d = new Date(ms + 7 * 3600000);
  return `${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, ' ')} ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())}`;
};
// access log Apache (UTC+0700)
const clf = (ms) => {
  const d = new Date(ms + 7 * 3600000);
  return `${p2(d.getUTCDate())}/${MON[d.getUTCMonth()]}/${d.getUTCFullYear()}:${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}:${p2(d.getUTCSeconds())} +0700`;
};

const base = Math.floor(NOW / 1000) - 7200;
let seq = 0;
const LAB = { id: '001', name: 'lab-target', ip: '10.20.0.10' };
const WEB = { id: '002', name: 'web-01', ip: '10.20.0.20' };
const ATTACKER = '10.99.0.50';
const SCANNER = '203.0.113.77';
const BRUTE = { id: ['T1110'], technique: ['Brute Force'], tactic: ['Credential Access'] };

const lines = [];
const add = (ms, rule, agent, extra = {}) => {
  seq += 1;
  lines.push({ timestamp: iso(ms), id: `${base}.${1000 + seq}`, rule, agent, location: 'journald', ...extra });
};

// Hari sebelumnya (di luar jendela 24 jam, tidak tampil di tabel): alerts.json mencakup 24 jam penuh, jadi UI tidak
// menampilkan catatan cakupan data parsial.
{
  const t = at(24 * 60 + 40);
  add(t, { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.' }, LAB,
    { full_log: `${syslog(t)} lab-target sudo: operator : TTY=pts/0 ; PWD=/home/operator ; USER=root ; COMMAND=/usr/bin/apt update` });
}
// Latar: aktivitas rutin host (noise).
for (let i = 0; i < 6; i++) {
  const t = at(170 - i * 25);
  add(t, { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.' }, LAB,
    { full_log: `${syslog(t)} lab-target sudo: operator : TTY=pts/0 ; PWD=/home/operator ; USER=root ; COMMAND=/usr/bin/apt update` });
}
// Brute force SSH: 8 percobaan (username berbeda, 2 menit), korelasi 5712, lalu login berhasil.
const TRIED = ['admin', 'root', 'test', 'ubuntu', 'guest', 'oracle', 'pi', 'user'];
const bruteLog = [];
for (let i = 0; i < 8; i++) {
  const t = at(62) + i * 15000 + (i % 3) * 1000; // ~15 s per percobaan
  const user = TRIED[i];
  const log = `${syslog(t)} lab-target sshd[${800 + i}]: Invalid user ${user} from ${ATTACKER} port ${40100 + i}`;
  bruteLog.push(log);
  add(t, { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user', mitre: BRUTE }, LAB, {
    data: { srcip: ATTACKER, srcport: String(40100 + i), dstuser: user },
    full_log: log,
  });
}
const tCorr = at(62) + 7 * 15000 + 1000 + 400;
add(tCorr, { id: '5712', level: 10, frequency: 8, description: 'sshd: brute force trying to get access to the system. Non existent user.', mitre: BRUTE }, LAB, {
  data: { srcip: ATTACKER, srcport: '40107' },
  full_log: bruteLog[7],
  previous_output: bruteLog.slice(0, 7).join('\n'),
});
const tOk = at(55);
add(tOk, { id: '5715', level: 3, description: 'sshd: authentication success.', mitre: { id: ['T1078'], technique: ['Valid Accounts'], tactic: ['Initial Access'] } }, LAB, {
  data: { srcip: ATTACKER, srcport: '40999', dstuser: 'labuser' },
  full_log: `${syslog(tOk)} lab-target sshd[901]: Accepted password for labuser from ${ATTACKER} port 40999 ssh2`,
});
const tSudo = at(53);
add(tSudo, { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.' }, LAB, {
  full_log: `${syslog(tSudo)} lab-target sudo: labuser : TTY=pts/1 ; PWD=/home/labuser ; USER=root ; COMMAND=/usr/bin/vi /etc/passwd`,
});
add(at(52), { id: '550', level: 7, description: 'Integrity checksum changed.', mitre: { id: ['T1565.001'], technique: ['Stored Data Manipulation'], tactic: ['Impact'] } }, LAB, {
  location: 'syscheck', syscheck: { path: '/etc/passwd', event: 'modified' },
  full_log: "File '/etc/passwd' modified\nMode: scheduled\nChanged attributes: size,mtime,md5,sha1,sha256",
});
// Pemindaian web ke web-01 dari alamat dokumentasi RFC 5737.
for (let i = 0; i < 5; i++) {
  const t = at(40 - i);
  add(t, { id: '31101', level: 5, description: 'Web server 400 error code.', mitre: { id: ['T1190'], technique: ['Exploit Public-Facing Application'], tactic: ['Initial Access'] } }, WEB, {
    data: { srcip: SCANNER, url: `/admin${i}.php` },
    full_log: `${SCANNER} - - [${clf(t)}] "GET /admin${i}.php HTTP/1.1" 404 196 "-" "Nikto"`,
  });
}
const tScan = at(35);
add(tScan, { id: '31151', level: 10, frequency: 12, description: 'Multiple web server 400 error codes from same source ip.', mitre: { id: ['T1595.002'], technique: ['Vulnerability Scanning'], tactic: ['Reconnaissance'] } }, WEB, {
  data: { srcip: SCANNER },
  full_log: `${SCANNER} - - [${clf(tScan)}] "GET /phpmyadmin/ HTTP/1.1" 404 196 "-" "Nikto"`,
});

lines.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
fs.writeFileSync(path.join(out, 'alerts.json'), `${lines.map((l) => JSON.stringify(l)).join('\n')}\n`);
fs.writeFileSync(path.join(out, 'agents.list'), '001 lab-target 10.20.0.10\n002 web-01 10.20.0.20\n');
// Baris log persis (urutan waktu) untuk tipografi video: auth.log host lab + alert korelasi.
const forFilm = lines.filter((l) => l.full_log && !l.full_log.startsWith('File ')).map((l) => ({
  ts: l.timestamp, id: l.id, rule: l.rule.id, level: l.rule.level, desc: l.rule.description, agent: l.agent.name, log: l.full_log,
}));
fs.writeFileSync(path.join(out, 'lines.json'), JSON.stringify({ now: iso(NOW), attacker: ATTACKER, corr_id: lines.find((l) => l.rule.id === '5712').id, lines: forFilm }, null, 1));
console.log(`fixture: ${lines.length} alert -> ${out}`);

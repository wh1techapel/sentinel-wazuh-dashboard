'use strict';
// Fixture alert sintetis untuk stack uji Academy, dengan cap waktu relatif terhadap sekarang. Alamat memakai rentang
// privat contoh dan RFC 5737 (dokumentasi); tidak ada data lab atau produksi.
// Alurnya: brute force SSH ke lab-target, login berhasil, sudo, perubahan berkas, dan pemindaian web ke web-01.
//   node make-fixture.js <folder-keluaran>            alur serangan lengkap
//   node make-fixture.js <folder-keluaran> rotated    "hari berikutnya": alerts.json baru tanpa alert lama, untuk
//                                                     menguji bahwa bukti dan triase tetap terbaca setelah rotasi
const fs = require('node:fs');
const path = require('node:path');

const out = process.argv[2] || path.join(__dirname, 'fixture');
const ROTATED = process.argv[3] === 'rotated';
fs.mkdirSync(out, { recursive: true });

const NOW = Date.now();
const ts = (minAgo) => new Date(NOW - minAgo * 60000).toISOString().replace('Z', '+0000');
// Id alert Wazuh = <epoch>.<offset>. Setelah rotasi, epoch-nya berbeda sehingga tidak ada id yang sama.
const base = Math.floor(NOW / 1000) - (ROTATED ? 600 : 7200);
let seq = 0;
const LAB = { id: '001', name: 'lab-target', ip: '10.20.0.10' };
const WEB = { id: '002', name: 'web-01', ip: '10.20.0.20' };
const ATTACKER = '10.99.0.50';
const SCANNER = '203.0.113.77';
const BRUTE = { id: ['T1110'], technique: ['Brute Force'], tactic: ['Credential Access'] };

const lines = [];
const add = (minAgo, rule, agent, extra = {}) => {
  seq += 1;
  lines.push({ timestamp: ts(minAgo), id: `${base}.${1000 + seq}`, rule, agent, location: 'journald', ...extra });
};

if (ROTATED) {
  // Hari berikutnya: hanya aktivitas baru yang ringan.
  for (let i = 0; i < 3; i++) {
    add(8 - i, { id: '31101', level: 5, description: 'Web server 400 error code.' }, WEB, {
      data: { srcip: '198.51.100.23', url: `/old${i}.bak` },
      full_log: `198.51.100.23 - - [13/Nov/2026:08:0${i}:00 +0000] "GET /old${i}.bak HTTP/1.1" 404 196 "-" "curl/8.5"`,
    });
  }
  add(5, { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.' }, LAB,
    { full_log: 'Nov 13 08:05:00 lab-target sudo: operator : TTY=pts/0 ; PWD=/home/operator ; USER=root ; COMMAND=/usr/bin/apt upgrade' });
  lines.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  fs.writeFileSync(path.join(out, 'alerts.json'), `${lines.map((l) => JSON.stringify(l)).join('\n')}\n`);
  console.log(`fixture (setelah rotasi): ${lines.length} alert -> ${out}`);
  process.exit(0);
}

// Latar: aktivitas rutin host (noise).
for (let i = 0; i < 6; i++) {
  add(170 - i * 25, { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.' }, LAB,
    { full_log: `Nov 12 0${i}:10:00 lab-target sudo: operator : TTY=pts/0 ; PWD=/home/operator ; USER=root ; COMMAND=/usr/bin/apt update` });
}
// Brute force SSH: 8 percobaan, korelasi 5712, lalu login berhasil.
const TRIED = ['admin', 'root', 'test', 'ubuntu', 'guest', 'oracle', 'pi', 'user'];
for (let i = 0; i < 8; i++) {
  const user = TRIED[i];
  add(62 - i * 0.2, { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user', mitre: BRUTE }, LAB, {
    data: { srcip: ATTACKER, srcport: String(40100 + i), dstuser: user },
    full_log: `Nov 12 10:0${i}:0${i} lab-target sshd[${800 + i}]: Invalid user ${user} from ${ATTACKER} port ${40100 + i}`,
  });
}
add(60.3, { id: '5712', level: 10, frequency: 8, description: 'sshd: brute force trying to get access to the system. Non existent user.', mitre: BRUTE }, LAB, {
  data: { srcip: ATTACKER, srcport: '40107' },
  full_log: `Nov 12 10:07:07 lab-target sshd[807]: Invalid user user from ${ATTACKER} port 40107`,
  previous_output: Array.from({ length: 7 }, (_, i) => `Nov 12 10:0${i}:0${i} lab-target sshd[${800 + i}]: Invalid user ${TRIED[i]} from ${ATTACKER} port ${40100 + i}`).join('\n'),
});
add(55, { id: '5715', level: 3, description: 'sshd: authentication success.', mitre: { id: ['T1078'], technique: ['Valid Accounts'], tactic: ['Initial Access'] } }, LAB, {
  data: { srcip: ATTACKER, srcport: '40999', dstuser: 'labuser' },
  full_log: `Nov 12 10:12:40 lab-target sshd[901]: Accepted password for labuser from ${ATTACKER} port 40999 ssh2`,
});
add(53, { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.' }, LAB, {
  full_log: 'Nov 12 10:14:02 lab-target sudo: labuser : TTY=pts/1 ; PWD=/home/labuser ; USER=root ; COMMAND=/usr/bin/vi /etc/passwd',
});
add(52, { id: '550', level: 7, description: 'Integrity checksum changed.', mitre: { id: ['T1565.001'], technique: ['Stored Data Manipulation'], tactic: ['Impact'] } }, LAB, {
  location: 'syscheck', syscheck: { path: '/etc/passwd', event: 'modified' },
  full_log: "File '/etc/passwd' modified\nMode: scheduled\nChanged attributes: size,mtime,md5,sha1,sha256",
});
// Pemindaian web ke web-01 dari alamat dokumentasi RFC 5737.
for (let i = 0; i < 5; i++) {
  add(40 - i, { id: '31101', level: 5, description: 'Web server 400 error code.', mitre: { id: ['T1190'], technique: ['Exploit Public-Facing Application'], tactic: ['Initial Access'] } }, WEB, {
    data: { srcip: SCANNER, url: `/admin${i}.php` },
    full_log: `${SCANNER} - - [12/Nov/2026:10:3${i}:00 +0000] "GET /admin${i}.php HTTP/1.1" 404 196 "-" "Nikto"`,
  });
}
add(35, { id: '31151', level: 10, frequency: 12, description: 'Multiple web server 400 error codes from same source ip.', mitre: { id: ['T1595.002'], technique: ['Vulnerability Scanning'], tactic: ['Reconnaissance'] } }, WEB, {
  data: { srcip: SCANNER },
  full_log: `${SCANNER} - - [12/Nov/2026:10:36:00 +0000] "GET /phpmyadmin/ HTTP/1.1" 404 196 "-" "Nikto"`,
});

lines.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
fs.writeFileSync(path.join(out, 'alerts.json'), `${lines.map((l) => JSON.stringify(l)).join('\n')}\n`);
fs.writeFileSync(path.join(out, 'agents.list'), '001 lab-target 10.20.0.10\n002 web-01 10.20.0.20\n');
console.log(`fixture: ${lines.length} alert -> ${out}`);

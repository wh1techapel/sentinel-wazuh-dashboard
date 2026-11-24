// Demonstration data for the SENTINEL Solo commercial (adapted from the V1/V2 film fixture). Wazuh alerts.json format, using the rule ids
// and descriptions this lab really produces. Public sources are RFC 5737
// documentation addresses with fixed locations; lab addresses are private.
import { writeFileSync } from 'node:fs';
const out = process.argv[2];
let seed = 20261106;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (l) => l[Math.floor(rand() * l.length)];
const NOW = Date.now(), MIN = 60000, HOUR = 60 * MIN;
const agents = { '000': { id: '000', name: 'wazuh.manager' }, '001': { id: '001', name: 'raspi-01', ip: '10.10.20.10' } };
const locations = {
  '203.0.113.24': { city: 'Frankfurt', country: 'Germany', lat: 50.1109, lon: 8.6821 },
  '203.0.113.77': { city: 'Amsterdam', country: 'Netherlands', lat: 52.3676, lon: 4.9041 },
  '198.51.100.17': { city: 'Singapore', country: 'Singapore', lat: 1.3521, lon: 103.8198 },
  '198.51.100.140': { city: 'Sao Paulo', country: 'Brazil', lat: -23.5505, lon: -46.6333 },
  '192.0.2.45': { city: 'Seoul', country: 'South Korea', lat: 37.5665, lon: 126.978 },
  '192.0.2.201': { city: 'Ashburn', country: 'United States', lat: 39.0438, lon: -77.4874 },
  '203.0.113.150': { city: 'Mumbai', country: 'India', lat: 19.076, lon: 72.8777 },
  '192.0.2.88': { city: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503 },
  '203.0.113.9': { city: 'Hanoi', country: 'Vietnam', lat: 21.0278, lon: 105.8342 },
};
const GUESS = { id: ['T1110.001', 'T1021.004'], technique: ['Password Guessing', 'SSH'], tactic: ['Credential Access', 'Lateral Movement'] };
const BRUTE = { id: ['T1110'], technique: ['Brute Force'], tactic: ['Credential Access'] };
const VALID = { id: ['T1078'], technique: ['Valid Accounts'], tactic: ['Defense Evasion', 'Persistence', 'Privilege Escalation', 'Initial Access'] };
const SUDO = { id: ['T1548.003'], technique: ['Sudo and Sudo Caching'], tactic: ['Privilege Escalation', 'Defense Evasion'] };
const FIM = { id: ['T1565.001'], technique: ['Stored Data Manipulation'], tactic: ['Impact'] };
export const RULES = {
  invalid: { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user', groups: ['syslog', 'sshd', 'authentication_failed', 'invalid_login'], mitre: GUESS },
  failed: { id: '5760', level: 5, description: 'sshd: authentication failed.', groups: ['syslog', 'sshd', 'authentication_failed'], mitre: GUESS },
  bruteInvalid: { id: '5712', level: 10, description: 'sshd: brute force trying to get access to the system. Non existent user.', groups: ['syslog', 'sshd', 'authentication_failures'], mitre: BRUTE },
  bruteFailed: { id: '5763', level: 10, description: 'sshd: brute force trying to get access to the system. Authentication failed.', groups: ['syslog', 'sshd', 'authentication_failures'], mitre: BRUTE },
  success: { id: '5715', level: 3, description: 'sshd: authentication success.', groups: ['syslog', 'sshd', 'authentication_success'], mitre: VALID },
  sudo: { id: '5402', level: 3, description: 'Successful sudo to ROOT executed.', groups: ['syslog', 'sudo'], mitre: SUDO },
  fim: { id: '550', level: 7, description: 'Integrity checksum changed.', groups: ['ossec', 'syscheck', 'syscheck_entry_modified'], mitre: FIM },
  dpkg: { id: '2902', level: 7, description: 'New dpkg (Debian Package) installed.', groups: ['syslog', 'dpkg', 'config_changed'] },
};
const USERS = ['admin', 'root', 'test', 'ubuntu', 'pi', 'guest', 'user1'];
const syslog = (t) => { const d = new Date(t); return `${d.toUTCString().slice(8, 11)} ${String(d.getUTCDate()).padStart(2, ' ')} ${d.toUTCString().slice(17, 25)}`; };
const stamp = (t) => new Date(t).toISOString().replace('Z', '+0000');
const mk = (t, rule, agent, ip, log, i, extra = {}) => JSON.stringify({
  timestamp: stamp(t), rule: { ...rule, firedtimes: 1, mail: false }, agent,
  manager: { name: 'wazuh.manager' }, id: `${Math.floor(t / 1000)}.${100000 + i}`, full_log: log,
  decoder: { name: rule.groups.includes('sshd') ? 'sshd' : rule.groups[0] }, location: rule.groups.includes('sshd') ? '/var/log/auth.log' : 'journald',
  ...(ip ? { data: { srcip: ip } } : {}),
  ...extra,
});
const ssh = (t, name, ip) => `${syslog(t)} ${name} sshd[${2000 + Math.floor(rand() * 7000)}]: Failed password for invalid user ${pick(USERS)} from ${ip} port ${30000 + Math.floor(rand() * 30000)} ssh2`;
const lines = [];
const ips = Object.keys(locations);
let n = 0;
for (let i = 0; i < 196; i++) {
  const t = NOW - 2 * MIN - rand() * 23 * HOUR;
  const a = rand() < .78 ? agents['001'] : agents['000'];
  const r = rand();
  if (r < .78) {
    const ip = pick(ips);
    const rule = r < .05 ? RULES.bruteInvalid : r < .09 ? RULES.bruteFailed : r < .45 ? RULES.invalid : RULES.failed;
    lines.push([t, mk(t, rule, a, ip, ssh(t, a.name, ip), n++)]);
  } else if (r < .9) {
    lines.push([t, mk(t, RULES.sudo, a, null, `${syslog(t)} ${a.name} sudo: kelompok2 : TTY=pts/0 ; PWD=/home/kelompok2 ; USER=root ; COMMAND=/usr/bin/systemctl status mosquitto`, n++)]);
  } else if (r < .96) {
    lines.push([t, mk(t, RULES.dpkg, a, null, `${syslog(t)} status installed demo-package:arm64 1.0`, n++)]);
  } else {
    lines.push([t, mk(t, RULES.fim, a, null, `File '/etc/mosquitto/conf.d/lab.conf' modified`, n++)]);
  }
}
// Story for the commercial (still demonstration data, labelled on screen): one source, 203.0.113.24,
// guesses SSH passwords on raspi-01 for about seven minutes, 38 to 31 minutes before "now". It follows
// the shape of a real lab alert (detection/evidence/sandbox-alerts.jsonl): every 8th failure inside
// 120 s fires 5763 (level 10), with the previous seven matching lines in previous_output, newest first,
// and the eighth line as full_log. The journald location matches the Pi.
const STORY_IP = '203.0.113.24';
const pi = agents['001'];
const fails = [];
let tStory = NOW - 38 * MIN;
for (let i = 0; i < 32; i++) {
  tStory += 11000 + rand() * 4000;
  const port = 40000 + Math.floor(rand() * 20000);
  const user = pick(['root', 'admin', 'ubuntu', 'pi', 'user']);
  const log = `${syslog(tStory)} ${pi.name} sshd[${3100 + i}]: Failed password for ${user} from ${STORY_IP} port ${port} ssh2`;
  fails.push(log);
  const data = { srcip: STORY_IP, srcport: String(port), dstuser: user };
  lines.push([tStory, mk(tStory, RULES.failed, pi, STORY_IP, log, n++, { data, location: 'journald' })]);
  if ((i + 1) % 8 === 0) {
    const prev = fails.slice(-8, -1).reverse().join('\n');
    lines.push([tStory + 40, mk(tStory + 40, RULES.bruteFailed, pi, STORY_IP, log, n++, { data, location: 'journald', previous_output: prev })]);
  }
}
// The lab's real noise pattern (rule 40704, a crash-looping service on the manager host),
// so build -12 shows how repeated alerts are rolled up instead of pushing others out.
const NOISE = { id: '40704', level: 5, description: 'Systemd: Service exited due to a failure.', groups: ['local', 'systemd'] };
for (let i = 0; i < 1200; i++) {
  const t = NOW - 3 * MIN - rand() * 22 * HOUR;
  lines.push([t, mk(t, NOISE, agents['000'], null, `${syslog(t)} iotshield-soc systemd[1]: wazuh-dashboard.service: Main process exited, code=exited, status=1/FAILURE`, n++)]);
}
lines.sort((x, y) => x[0] - y[0]);
writeFileSync(`${out}/alerts.json`, lines.map((l) => l[1]).join('\n') + '\n');
writeFileSync(`${out}/agents.list`, '001 raspi-01 10.10.20.10\n');
writeFileSync(`${out}/known-locations.json`, JSON.stringify(locations, null, 2));
console.log(lines.length, 'alerts');

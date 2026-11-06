'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createAlertsService, detectService } = require('../lib/alertsService');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-test-'));
const target = { lat: -7.4, lon: 109.2, city: 'Purwokerto', country: 'Indonesia' };
const NOW = Date.now();
const iso = (minAgo) => new Date(NOW - minAgo * 60000).toISOString().replace('Z', '+0000');
let n = 0;
const line = (minAgo, rule, agent, data) => JSON.stringify({
  timestamp: iso(minAgo), rule, agent, id: `x.${n++}`, full_log: 'log', ...(data ? { data } : {}),
});
const MGR = { id: '000', name: 'wazuh.manager' };
const PI = { id: '001', name: 'raspi-01', ip: '10.10.20.10' };
const NOISE = { id: '40704', level: 5, description: 'Systemd: Service exited due to a failure.' };
const BRUTE = { id: '5712', level: 10, description: 'sshd: brute force trying to get access to the system.' };
const GUESS = { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user' };

function service(lines) {
  const file = path.join(dir, `a${n++}.json`);
  fs.writeFileSync(file, lines.join('\n') + '\n');
  return createAlertsService({ alertsPath: file, serverIp: '172.30.40.10', target, clientKeysPath: '/nonexistent' });
}

test('a noisy host event cannot push an old attack out of the window', async () => {
  const lines = [line(600, BRUTE, PI, { srcip: '10.10.99.50' })];
  for (let i = 0; i < 5000; i++) lines.push(line(500 - i * .05, NOISE, MGR));
  const { alerts, meta } = await service(lines).getAlerts({ hours: 24, limit: 500 });
  assert.ok(alerts.some((a) => a.rule_id === '5712'), 'attack from 10 hours ago is still there');
  assert.strictEqual(alerts.filter((a) => a.rule_id === '40704').length, 50);
  assert.strictEqual(meta.rolled_up, 4950);
  assert.strictEqual(meta.rollups[0].rule_id, '40704');
  assert.strictEqual(meta.rollups[0].hidden, 4950);
  // The file itself only starts 10 hours ago, so it cannot prove the full 24 hours.
  assert.strictEqual(meta.coverage.complete, false);
  assert.strictEqual(meta.coverage.reason, 'file-start');
});

test('critical alerts are never rolled up', async () => {
  const lines = Array.from({ length: 400 }, (_, i) => line(i * .01, BRUTE, PI, { srcip: '10.10.99.50' }));
  const { alerts, meta } = await service(lines).getAlerts({ hours: 24, limit: 1000 });
  assert.strictEqual(alerts.length, 400);
  assert.strictEqual(meta.rolled_up, 0);
});

test('repeats from one source are capped but counted', async () => {
  const lines = Array.from({ length: 700 }, (_, i) => line(i * .01, GUESS, PI, { srcip: '10.10.99.50' }));
  const { alerts, meta } = await service(lines).getAlerts({ hours: 24, limit: 1000 });
  assert.strictEqual(alerts.length, 300);
  assert.strictEqual(meta.rolled_up, 400);
  assert.strictEqual(meta.rollups[0].source_ip, '10.10.99.50');
});

test('hitting the limit reports exactly how far back the data goes', async () => {
  const lines = [];
  for (let i = 0; i < 400; i++) lines.push(line(300 - i * .1, GUESS, PI, { srcip: `10.10.99.${i % 200}` }));
  const { alerts, meta } = await service(lines).getAlerts({ hours: 24, limit: 100 });
  assert.strictEqual(alerts.length, 100);
  assert.strictEqual(meta.coverage.complete, false);
  const oldest = Math.min(...alerts.map((a) => Date.parse(a.timestamp)));
  assert.ok(Math.abs(Date.parse(meta.coverage.from) - oldest) < 2000);
});

test('destination is the attacked machine, never the backend container', async () => {
  const { alerts } = await service([
    line(1, BRUTE, PI, { srcip: '10.10.99.50' }),
    line(2, GUESS, MGR, { srcip: '10.10.99.50' }),
    line(3, GUESS, PI, { srcip: '10.10.99.50', dstip: '10.10.20.99' }),
    line(4, GUESS, { id: '002', name: 'x', ip: 'any' }, { srcip: '10.10.99.50' }),
  ]).getAlerts({ hours: 24, limit: 10 });
  const by = (rid, name) => alerts.find((a) => a.rule_id === rid && a.agent_name === name);
  assert.strictEqual(by('5712', 'raspi-01').destination_ip, '10.10.20.10');
  assert.strictEqual(by('5710', 'wazuh.manager').destination_ip, null);
  assert.strictEqual(by('5710', 'raspi-01').destination_ip, '10.10.20.99');
  assert.strictEqual(by('5710', 'x').destination_ip, null);
  assert.ok(alerts.every((a) => a.destination_ip !== '172.30.40.10'));
});

test('a private source shows its network, not the location of the server', async () => {
  const { alerts } = await service([
    line(1, GUESS, PI, { srcip: '10.10.99.50' }),
    line(2, GUESS, PI, { srcip: '100.66.249.68' }),
    line(3, NOISE, MGR),
  ]).getAlerts({ hours: 24, limit: 10 });
  const lab = alerts.find((a) => a.source_ip === '10.10.99.50');
  assert.strictEqual(lab.source_country, 'Internal');
  assert.strictEqual(lab.source_city, '10.10.99.0/24');
  assert.strictEqual(lab.has_external_ip, false);
  assert.strictEqual(alerts.find((a) => a.source_ip === '100.66.249.68').source_city, 'Tailscale');
  const host = alerts.find((a) => a.rule_id === '40704');
  assert.strictEqual(host.has_source_ip, false);
  assert.strictEqual(host.source_ip, 'host lokal');
  assert.strictEqual(host.has_external_ip, false);
});

test('services for the lab scenarios are recognised', async () => {
  assert.strictEqual(detectService('IoT Shield: banjir koneksi MQTT dari satu sumber').service, 'MQTT');
  assert.strictEqual(detectService('IoT Shield: ICMP flood dari satu sumber').service, 'ICMP');
  assert.strictEqual(detectService('IoT Shield: port scan dari satu sumber').service, 'SCAN');
  assert.strictEqual(detectService('sshd: insecure connection attempt (scan).').service, 'SSH');
  const { alerts } = await service([line(1, { id: '100311', level: 10, description: 'IoT Shield: port scan dari satu sumber' }, PI, { srcip: '10.10.99.50', dstport: '23' })]).getAlerts({ hours: 24, limit: 10 });
  assert.strictEqual(alerts[0].port, 23);
});

test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

import { destinationText, agentText, summarizeScenarios } from './scenarios';
import { matchesText } from './aggregate';

const base = { timestamp: '2026-11-06T09:00:00Z', rule_level: 10, has_source_ip: true, source_ip: '10.10.99.253' };
const S = (code) => ({ code, name: code, reason: 'x', rule_kind: 'iotshield' });

test('destination from the log line shows the address and port', () => {
  const d = destinationText({ ...base, destination_ip: '10.10.20.10', destination_source: 'log', destination_port: 23 });
  expect(d).toMatchObject({ known: true, main: '10.10.20.10:23', note: 'tercatat di log' });
});

test('destination from the reporting agent is labelled as such', () => {
  const d = destinationText({ ...base, destination_ip: '10.10.20.10', destination_source: 'agent', destination_host: 'raspi-01' });
  expect(d.main).toBe('10.10.20.10 · raspi-01');
  expect(d.note).toMatch(/agent pelapor/);
});

test('no evidence means "Tidak diketahui", never a container address or name', () => {
  const d = destinationText({ ...base, destination_ip: null, destination_source: null, destination_host: 'iotshield-soc', agent_name: 'wazuh.manager', agent_ip: '172.30.10.2' });
  expect(d).toMatchObject({ known: false, main: 'Tidak diketahui' });
  expect(d.note).toMatch(/iotshield-soc/);
  expect(JSON.stringify(d)).not.toMatch(/172\.30|wazuh\.manager/);
});

test('the manager agent is described, not shown as the attacked machine', () => {
  expect(agentText({ agent_id: '000', agent_name: 'wazuh.manager', agent_is_manager: true })).toMatch(/^Manager Wazuh/);
  expect(agentText({ agent_id: '001', agent_name: 'raspi-01', agent_ip: '10.10.20.10' })).toBe('raspi-01 (#001, 10.10.20.10)');
});

test('scenario summary counts real scenario alerts only', () => {
  const sum = summarizeScenarios([
    { ...base, id: 1, scenario: S('S3'), destination_ip: '10.10.20.10', destination_source: 'log' },
    { ...base, id: 2, scenario: S('S3'), timestamp: '2026-11-06T09:05:00Z', destination_ip: '10.10.30.10', destination_source: 'log' },
    { ...base, id: 3, scenario: S('S1'), synthetic: true },
    { ...base, id: 4, scenario: null, rule_level: 5 },
  ]);
  expect(sum.S3.count).toBe(2);
  expect(sum.S3.last.id).toBe(2);
  expect([...sum.S3.targets].sort()).toEqual(['10.10.20.10', '10.10.30.10']);
  expect(sum.S1.count).toBe(0);
  expect(sum.S4.count).toBe(0);
  expect(sum.S6.count).toBe(0);
});

test('search finds alerts by scenario code and name', () => {
  const a = { ...base, rule_description: 'IoT Shield S4: MQTT connection flood', scenario: { code: 'S4', name: 'MQTT Connection Flood' } };
  expect(matchesText(a, 's4')).toBe(true);
  expect(matchesText(a, 'connection flood')).toBe(true);
  expect(matchesText({ ...a, scenario: null, rule_description: 'x' }, 's4')).toBe(false);
});

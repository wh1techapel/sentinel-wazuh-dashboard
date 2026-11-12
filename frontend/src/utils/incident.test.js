import { buildIncident, reportChecklist, wazuhArchiveHint } from './incident';
import { countByTriage, filterByTriage, triageStatusOf, newestFirst } from './triage';
import { activityText } from './academy';

const ev = (id, ts, extra = {}) => ({
  id, alert_id: `a.${id}`, note: '',
  alert: { id: `a.${id}`, timestamp: ts, rule_id: '5710', rule_level: 5, rule_description: 'sshd: invalid user',
    source_ip: '10.99.0.50', has_source_ip: true, agent_name: 'lab-target', agent_id: '001',
    mitre_id: ['T1110'], mitre_technique: ['Brute Force'], mitre_tactic: ['Credential Access'], ...extra },
});

const sample = {
  title: 'Brute force', category: 'brute_force', severity: 'high', verdict: 'true_positive',
  summary: 'x', impact: '', recommendation: 'y',
  notes: [{ id: 1, body: 'cek', created_at: '2026-11-12T03:30:00.000Z' }],
  evidence: [
    ev(2, '2026-11-12T03:10:00.000Z', { rule_id: '5712', rule_level: 10, full_log: 'sshd[1]: Invalid user test from 10.99.0.50 port 1',
      correlation: { previous_output: 'sshd[2]: Invalid user root from 10.99.0.50 port 2\nsshd[3]: Invalid user root from 10.99.0.50 port 3' } }),
    ev(1, '2026-11-12T03:00:00.000Z', { full_log: 'sshd[0]: Invalid user admin from 10.99.0.50 port 0' }),
    ev(3, '2026-11-12T03:20:00.000Z', { rule_id: '5715', rule_level: 3, full_log: 'sshd[9]: Accepted password for labuser from 10.99.0.50 port 9 ssh2',
      mitre_id: ['T1078'], mitre_technique: ['Valid Accounts'], mitre_tactic: ['Initial Access'] }),
    ev(4, '2026-11-12T03:25:00.000Z', { has_source_ip: false, source_ip: 'host lokal', rule_id: '550', rule_level: 7,
      full_log: "File '/etc/passwd' modified", mitre_id: [], mitre_technique: [], mitre_tactic: [] }),
  ],
};

test('the incident summary is built from the stored evidence snapshots', () => {
  const r = buildIncident(sample);
  expect(r.first).toBe('2026-11-12T03:00:00.000Z');
  expect(r.last).toBe('2026-11-12T03:25:00.000Z');
  expect(r.count).toBe(4);
  expect(r.maxLevel).toBe(10);
  expect(r.sources).toEqual([expect.objectContaining({ key: '10.99.0.50', count: 3 })]);
  expect(r.targets[0]).toEqual(expect.objectContaining({ key: 'lab-target', count: 4 }));
  expect(r.techniques.map((t) => t.key)).toEqual(['T1110', 'T1078']);
  expect(r.rules.map((x) => x.key)).toEqual(['5712', '550', '5710', '5715']);
  expect(r.accounts.map((a) => a.key)).toEqual(['root', 'admin', 'labuser', 'test']);
  expect(r.accounts.find((a) => a.key === 'root').count).toBe(2);
  expect(r.files.map((f) => f.key)).toEqual(['/etc/passwd']);
});

test('the timeline interleaves alerts (by event time) and analyst notes (by writing time)', () => {
  const kinds = buildIncident(sample).timeline.map((t) => (t.kind === 'alert' ? t.evidence.alert.rule_id : 'note'));
  expect(kinds).toEqual(['5710', '5712', '5715', '550', 'note']);
});

test('an empty case gives an empty but valid summary', () => {
  const r = buildIncident({ evidence: [], notes: [] });
  expect(r.first).toBe(null);
  expect(r.sources).toEqual([]);
  expect(r.timeline).toEqual([]);
});

test('the report checklist reports what is still missing', () => {
  const missing = reportChecklist(sample).filter((i) => !i.ok).map((i) => i.id);
  expect(missing).toEqual(['impact']);
  expect(reportChecklist({}).every((i) => !i.ok)).toBe(true);
});

test('the Wazuh archive hint follows the daily rotation layout (UTC)', () => {
  expect(wazuhArchiveHint('2026-11-12T23:59:00.000Z')).toBe('logs/alerts/2026/Nov/ossec-alerts-12.json.gz');
  expect(wazuhArchiveHint('2026-01-03T00:10:00+0000')).toBe('logs/alerts/2026/Jan/ossec-alerts-03.json.gz');
  expect(wazuhArchiveHint('bukan tanggal')).toBe(null);
});

test('triage helpers count and filter per status; unmarked alerts are "new"', () => {
  const alerts = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const marks = { a: { status: 'false_positive' }, b: { status: 'investigating' } };
  expect(triageStatusOf(marks, 'c')).toBe('new');
  expect(countByTriage(alerts, marks)).toEqual({ new: 1, investigating: 1, true_positive: 0, false_positive: 1, benign: 0, escalated: 0 });
  expect(filterByTriage(alerts, marks, 'new').map((a) => a.id)).toEqual(['c']);
  expect(filterByTriage(alerts, marks, '').length).toBe(3);
  expect(newestFirst([{ timestamp: '2026-11-12T01:00:00Z' }, { timestamp: '2026-11-12T02:00:00Z' }])[0].timestamp).toBe('2026-11-12T02:00:00Z');
});

test('history entries describe triage and bulk evidence', () => {
  expect(activityText({ action: 'triage.set', detail: { status: 'false_positive', count: 12 } }))
    .toEqual({ label: 'Menandai triase', detail: 'False positive · 12 alert' });
  expect(activityText({ action: 'evidence.add_bulk', detail: { title: 'K', count: 5 } }).detail).toBe('"K" · 5 alert');
});

test('log search looks inside the raw Wazuh log lines, including correlation lines', () => {
  // eslint-disable-next-line global-require
  const { matchesLog } = require('../academy/LogSearch');
  const a = { full_log: 'sshd[1]: Accepted password for labuser from 10.99.0.50', correlation: { previous_output: 'Invalid user root from x' } };
  expect(matchesLog(a, 'accepted PASSWORD')).toBe(true);
  expect(matchesLog(a, 'invalid user root')).toBe(true);
  expect(matchesLog(a, '/etc/passwd')).toBe(false);
  expect(matchesLog(a, '   ')).toBe(true);
});

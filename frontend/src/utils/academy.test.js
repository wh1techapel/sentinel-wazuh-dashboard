import { roleLabel, initials, activityText, prefsPayload, splitPrefs, isStaff } from './academy';
import { modeFromUser } from './mode';
import { navGroups, pageFor } from '../nav';
import { currentQueryString } from '../academy/SavedQueries';
import { defaultCaseTitle } from '../academy/AddToCase';

test('role labels keep the Protect wording for the single admin', () => {
  expect(roleLabel({ role: 'admin' })).toBe('Administrator');
  expect(roleLabel({ role: 'teacher' })).toBe('Guru');
  expect(roleLabel({ role: 'student' })).toBe('Siswa');
  expect(roleLabel(null)).toBe('Analis SOC');
  expect(isStaff({ role: 'teacher' })).toBe(true);
  expect(isStaff({ role: 'student' })).toBe(false);
});

test('initials come from the display name', () => {
  expect(initials({ display_name: 'Ani Lestari', username: 'ani' })).toBe('AL');
  expect(initials({ username: 'admin' })).toBe('AD');
});

test('mode falls back to the account shape when /api/health is unreachable', () => {
  expect(modeFromUser({ id: 3, username: 'ani', role: 'student' })).toBe('academy');
  expect(modeFromUser({ username: 'admin', role: 'admin' })).toBe(null);
  expect(modeFromUser(null)).toBe(null);
});

test('Protect navigation is unchanged; Academy adds workspace and, for staff, class pages', () => {
  const labels = (groups) => groups.map((g) => g.label);
  expect(labels(navGroups('protect', 'admin'))).toEqual(['Pantau', 'Selidiki', 'Analisis']);
  expect(labels(navGroups('academy', 'student'))).toEqual(['Pantau', 'Selidiki', 'Workspace', 'Analisis']);
  expect(labels(navGroups('academy', 'teacher'))).toEqual(['Pantau', 'Selidiki', 'Workspace', 'Analisis', 'Kelas']);
});

test('JAGAD AI is hidden for Academy students but kept for staff and Protect', () => {
  const analisisItems = (mode, role) => {
    const g = navGroups(mode, role).find((x) => x.label === 'Analisis');
    return g ? g.items.map((i) => i.id) : [];
  };
  expect(analisisItems('academy', 'student')).not.toContain('jagad');
  expect(analisisItems('academy', 'student')).toContain('reports');
  expect(analisisItems('academy', 'teacher')).toContain('jagad');
  expect(analisisItems('academy', 'admin')).toContain('jagad');
  expect(analisisItems('protect', 'admin')).toContain('jagad');
});

test('pages outside the mode or role do not exist for that user', () => {
  expect(pageFor('/cases', 'protect', 'admin')).toBe(null);
  expect(pageFor('/cases', 'academy', 'student').id).toBe('cases');
  expect(pageFor('/classes', 'academy', 'student')).toBe(null);
  expect(pageFor('/review', 'academy', 'teacher').group).toBe('Kelas');
  expect(pageFor('/settings', 'academy', 'student').id).toBe('settings');
  expect(pageFor('/alerts').id).toBe('alerts');
});

test('account preferences round-trip between dashboard state and the server payload', () => {
  const settings = { refreshSec: 10, hours: 72, limit: 2000, tz: 'WITA', wazuhUrl: 'https://x/' };
  const payload = prefsPayload({ settings, dataSource: 'real', agentScope: '001', sidebarCollapsed: true });
  expect(payload).toEqual({ refreshSec: 10, hours: 72, limit: 2000, tz: 'WITA', dataSource: 'real', agentScope: '001', sidebar: 'rail' });
  const back = splitPrefs(payload);
  expect(back.settingsPatch).toEqual({ refreshSec: 10, hours: 72, limit: 2000, tz: 'WITA' });
  expect(back.sidebarCollapsed).toBe(true);
  expect(splitPrefs({}).sidebarCollapsed).toBe(undefined);
});

test('history entries read as sentences', () => {
  expect(activityText({ action: 'evidence.add', detail: { title: 'Brute force', rule_id: '5712' } }))
    .toEqual({ label: 'Menambah bukti', detail: '"Brute force" · rule 5712' });
  expect(activityText({ action: 'login', detail: null })).toEqual({ label: 'Masuk', detail: '' });
});

test('saved filters ignore the open alert detail', () => {
  expect(currentQueryString({ level: 'critical', q: 'sshd', id: 'x.1' })).toBe('level=critical&q=sshd');
  expect(currentQueryString({})).toBe('');
});

test('a new case gets a readable default title', () => {
  expect(defaultCaseTitle({ rule_description: 'sshd: brute force', source_ip: '10.0.0.5' })).toBe('sshd: brute force (10.0.0.5)');
  expect(defaultCaseTitle({ rule_description: 'File modified', has_source_ip: false, agent_name: 'web-01' })).toBe('File modified (web-01)');
  expect(defaultCaseTitle({ rule_description: 'x'.repeat(200), source_ip: '1.1.1.1' }).length).toBeLessThanOrEqual(120);
});

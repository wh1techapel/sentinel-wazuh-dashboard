import {
  isActiveReplay, speedText, phaseText, progressPct, replayAlertCounts, expectedSummary, truthRows, sessionsInEvidence,
} from './replay';

test('active sessions are queued or running only', () => {
  expect(['queued', 'running', 'done', 'stopped', 'failed', 'rejected'].map((status) => isActiveReplay({ status })))
    .toEqual([true, true, false, false, false, false]);
  expect(isActiveReplay(null)).toBe(false);
});

test('speed and phase labels', () => {
  expect(speedText('normal', { duration_min: { normal: 8, cepat: 2 } })).toBe('Normal · 8 mnt');
  expect(speedText('uji', { duration_min: { normal: 8 } })).toBe('Uji');
  expect(phaseText('tebak-kata-sandi')).toBe('tebak kata sandi');
  expect(phaseText('langkah-baru')).toBe('langkah baru');
  expect(phaseText(null)).toBe('-');
});

test('progress is a bounded percentage', () => {
  expect(progressPct({ events_sent: 31, events_total: 62 })).toBe(50);
  expect(progressPct({ events_sent: 5, events_total: 0 })).toBe(0);
  expect(progressPct({ events_sent: 70, events_total: 62 })).toBe(100);
});

test('alerts are counted per replay session; unlabeled and CLI alerts are not', () => {
  const alerts = [
    { id: 'a', replay: { session_id: 4 } }, { id: 'b', replay: { session_id: 4 } }, { id: 'c', replay: { session_id: 7 } },
    { id: 'd' }, { id: 'e', replay: { session_id: null } },
  ];
  expect(replayAlertCounts(alerts)).toEqual({ 4: 2, 7: 1 });
  expect(replayAlertCounts(undefined)).toEqual({});
});

test('expected alert summary from the engine verification', () => {
  expect(expectedSummary({ expected: [{ ok: true }, { ok: false }, { ok: true }] })).toEqual({ ok: 2, total: 3, all: false });
  expect(expectedSummary({ expected: [] })).toBeNull();
  expect(expectedSummary(null)).toBeNull();
});

test('answer key rows keep the scenario order and readable labels', () => {
  expect(truthRows({ ringkasan: 'x', penyerang: '10.99.0.5', catatan_baru: 'y' }).map((r) => r.label))
    .toEqual(['Yang terjadi', 'Penyerang', 'catatan baru']);
});

test('sessions referenced by a case come from evidence snapshots', () => {
  const evidence = [
    { alert: { replay: { session_id: 9 } } }, { alert: { replay: { session_id: 3 } } }, { alert: { replay: { session_id: 9 } } },
    { alert: {} }, { alert: { replay: { session_id: null } } },
  ];
  expect(sessionsInEvidence(evidence)).toEqual([3, 9]);
});

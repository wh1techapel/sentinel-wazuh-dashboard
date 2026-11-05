import { computeRisk } from './risk';

const NOW = Date.parse('2026-11-05T12:00:00Z');
const at = (minAgo, level, src = '10.10.99.50') => ({
  timestamp: new Date(NOW - minAgo * 60000).toISOString(), rule_level: level,
  source_ip: src || '172.30.40.10', has_source_ip: !!src,
});

test('hundreds of host events without a source are not an attack', () => {
  const r = computeRisk(Array.from({ length: 500 }, () => at(1, 5, null)), NOW);
  expect(r.score).toBe(0);
  expect(r.label).toBe('LOW');
  expect(r.active).toBe(false);
  expect(r.summary).not.toMatch(/serangan aktif/);
});

test('one brute force in progress is HIGH, not automatically maximum', () => {
  const r = computeRisk([...Array.from({ length: 8 }, () => at(2, 5)), at(1, 10)], NOW);
  expect(r.label).toBe('HIGH');
  expect(r.score).toBeLessThan(70);
  expect(r.sources).toBe(1);
  expect(r.active).toBe(true);
});

test('many critical alerts from several sources reach CRITICAL', () => {
  const a = ['10.10.99.50', '10.10.99.51', '10.10.99.52'].flatMap((ip) => [at(1, 10, ip), at(2, 10, ip)]);
  expect(computeRisk(a, NOW).label).toBe('CRITICAL');
});

test('a critical alert from yesterday does not read as happening now', () => {
  const r = computeRisk([at(600, 10)], NOW);
  expect(r.active).toBe(false);
  expect(r.label).toBe('LOW');
  expect(r.summary).toMatch(/Tidak ada event serangan/);
});

test('a critical host event counts, with no source IP claimed', () => {
  const r = computeRisk([at(1, 12, null)], NOW);
  expect(r.crit).toBe(1);
  expect(r.sources).toBe(0);
});

test('empty input is safe', () => {
  expect(computeRisk([], NOW).score).toBe(0);
  expect(computeRisk(undefined, NOW).label).toBe('LOW');
});

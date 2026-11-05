import { aggregateCountries, summarize } from './aggregate';

const alert = (o) => ({ timestamp: '2026-11-05T12:00:00Z', rule_level: 5, has_source_ip: true, has_external_ip: true, source_ip: '203.0.113.9', source_country: 'Vietnam', ...o });

test('rolled-up alerts stay in the totals and severity counts', () => {
  const s = summarize([alert({})], [{ hidden: 100, rule_level: 5 }, { hidden: 3, rule_level: 3 }]);
  expect(s.total).toBe(104);
  expect(s.medium).toBe(101);
  expect(s.low).toBe(3);
});

test('private addresses are never counted as a country', () => {
  const list = [alert({}), alert({ source_ip: '10.10.99.50', source_country: 'Internal', has_external_ip: false })];
  expect(summarize(list).countries).toBe(1);
  expect(summarize(list).ips).toBe(2);
  expect(aggregateCountries(list).map((c) => c.country)).toEqual(['Vietnam']);
});

test('host events are alerts but not sources', () => {
  const s = summarize([alert({ has_source_ip: false, has_external_ip: false, source_country: 'Indonesia' })]);
  expect(s.total).toBe(1);
  expect(s.ips).toBe(0);
  expect(s.countries).toBe(0);
});

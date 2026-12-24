import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sum, pct } from '../src/lib/money';
import { monthEnd, today } from '../src/lib/dates';
import { summarize, series, byCategory, type Row } from '../src/lib/summary';

const rows: Row[] = [
  { day: '2026-11-30', type: 'expense', category: 'Food', total: '0.10' },
  { day: '2026-12-01', type: 'expense', category: 'Food', total: '0.20' },
  { day: '2026-12-01', type: 'income', category: 'Salary', total: 60000 },
];
test('money has no float drift', () => { assert.equal(sum([0.1, 0.2]), 0.3); assert.equal(pct(1, 0), 0); });
test('dates follow Manila', () => {
  assert.equal(today(new Date('2026-12-31T16:30:00Z')), '2027-01-01');
  assert.equal(monthEnd('2028-02-10'), '2028-02-29');
});
test('summaries', () => {
  assert.deepEqual(summarize(rows), { income: 60000, expense: 0.3, net: 59999.7 });
  assert.equal(series(rows, 'month').length, 2);
  assert.equal(byCategory(rows, 'expense')[0].total, 0.3);
});

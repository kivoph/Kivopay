import { sum } from './money';
export type Row = { day: string; type: 'income' | 'expense'; category: string; total: number | string };
export function summarize(rows: Row[]) {
  const income = sum(rows.filter(r => r.type === 'income').map(r => r.total));
  const expense = sum(rows.filter(r => r.type === 'expense').map(r => r.total));
  return { income, expense, net: sum([income, -expense]) };
}
/** Group by day (YYYY-MM-DD) or month (YYYY-MM), oldest first. */
export function series(rows: Row[], by: 'day' | 'month') {
  const keys = [...new Set(rows.map(r => r.day.slice(0, by === 'day' ? 10 : 7)))].sort();
  return keys.map(k => ({ label: k, ...summarize(rows.filter(r => r.day.startsWith(k))) }));
}
export function byCategory(rows: Row[], type: 'income' | 'expense') {
  const m = new Map<string, number>();
  for (const r of rows) if (r.type === type) m.set(r.category, sum([m.get(r.category) ?? 0, r.total]));
  return [...m].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total);
}
/** Rule-based tips used when no AI key is configured. */
export function insights(now: Row[], prev: Row[]) {
  const a = summarize(now), b = summarize(prev), out: string[] = [];
  if (!now.length) return ['No income or expenses recorded this month yet. Add a transaction to get insights.'];
  out.push(a.net >= 0 ? `You are ahead by PHP ${a.net.toLocaleString()} this month.` : `Spending is PHP ${(-a.net).toLocaleString()} more than income this month.`);
  const top = byCategory(now, 'expense')[0];
  if (top) out.push(`Your biggest expense is ${top.name}: PHP ${top.total.toLocaleString()}.`);
  if (b.expense > 0) {
    const change = Math.round(((a.expense - b.expense) / b.expense) * 100);
    out.push(`Expenses are ${Math.abs(change)}% ${change >= 0 ? 'higher' : 'lower'} than all of last month.`);
  }
  if (a.income > 0) out.push(`You are keeping ${Math.round((a.net / a.income) * 100)}% of your income.`);
  return out;
}

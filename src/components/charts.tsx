'use client';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { peso } from '@/lib/money';
const axis = { fontSize: 11, stroke: '#64748b', tickLine: false, axisLine: false } as const;
const k = (n: number) => (Math.abs(n) >= 1000 ? n / 1000 + 'k' : String(n));
export function IncomeExpenseChart({ data }: { data: { label: string; income: number; expense: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ left: -10 }}>
        <CartesianGrid stroke="#e3ecfb" vertical={false} />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} tickFormatter={k} />
        <Tooltip formatter={v => peso(Number(v))} />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#0866f5" radius={[6, 6, 0, 0]} />
        <Bar dataKey="expense" name="Expenses" fill="#9cc3fb" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

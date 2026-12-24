'use client';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { peso } from '@/lib/money';
const axis = { fontSize: 11, stroke: '#64748b', tickLine: false, axisLine: false } as const;
const k = (n: number) => (Math.abs(n) >= 1000 ? n / 1000 + 'k' : String(n));
export function SpendingChart({ data }: { data: { label: string; expense: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ left: -10, right: 8, top: 8 }}>
        <CartesianGrid stroke="#e3ecfb" />
        <XAxis dataKey="label" {...axis} tickFormatter={(d: string) => d.slice(5)} />
        <YAxis {...axis} tickFormatter={k} />
        <Tooltip formatter={v => peso(Number(v))} />
        <Area dataKey="expense" name="Expenses" stroke="#0866f5" strokeWidth={2.5} fill="#0866f5" fillOpacity={0.12} dot={{ r: 3, fill: '#0866f5' }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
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

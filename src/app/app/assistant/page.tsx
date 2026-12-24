'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useApp } from '@/components/workspace';
import { Button } from '@/components/ui/button';
import { Card, ErrorNote } from '@/components/ui/card';

export default function Assistant() {
  const { has, ids } = useApp();
  const [log, setLog] = useState<{ q: string; a: string; ai: boolean }[]>([]);
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!has('ai')) return <Card>The AI Finance Assistant is part of the Complete plan. <Link className="text-brand underline" href="/app/billing">See plans</Link></Card>;
  async function ask(question: string) {
    if (!question.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/assistant', { method: 'POST', body: JSON.stringify({ question, ids }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setLog(l => [...l, { q: question, a: json.answer, ai: json.ai }]); setQ('');
    } catch (x) { setError((x as Error).message); }
    setBusy(false);
  }
  return (
    <div className="max-w-2xl space-y-3">
      <h1 className="text-2xl font-bold">AI Finance Assistant</h1>
      <p className="text-sm text-slate-500">Uses this month's and last month's totals for the workspace you're viewing.</p>
      <div className="flex flex-wrap gap-2">{['Where does my money go?', 'How can I spend less next month?', 'Am I profitable this month?'].map(s => <Button key={s} size="sm" variant="outline" onClick={() => ask(s)}>{s}</Button>)}</div>
      {log.map((m, i) => <Card key={i}><p className="mb-2 font-semibold">{m.q}</p><p className="whitespace-pre-line text-sm">{m.a}</p>{!m.ai && <p className="mt-2 text-xs text-slate-500">Built-in summary (AI service not available)</p>}</Card>)}
      {error && <ErrorNote message={error} />}
      <form className="flex gap-2" onSubmit={e => { e.preventDefault(); ask(q); }}>
        <input value={q} maxLength={500} onChange={e => setQ(e.target.value)} placeholder="Ask about your finances" /><Button disabled={busy}>{busy ? 'Thinking...' : 'Ask'}</Button>
      </form>
    </div>
  );
}

"use client";
import { useCallback, useEffect, useState } from "react";

const BANKS: Record<string, string[]> = {
  "Cash": ["Cash"],
  "E-wallets": ["GCash", "Maya", "ShopeePay", "GrabPay", "Coins.ph", "PalawanPay"],
  "Digital banks": ["GoTyme", "MariBank", "Tonik", "UNObank", "UnionDigital", "Maya Bank"],
  "Banks": ["AUB", "Bank of Commerce", "BDO", "BPI", "China Bank", "CIMB", "DBP", "EastWest", "HSBC", "Landbank", "Maybank", "Metrobank", "PBCOM", "PNB", "PSBank", "RCBC", "Security Bank", "UnionBank"],
  "Other": ["Rural bank / other"],
};

type Tx = { id: string; kind: "income" | "expense" | "bill"; amount: number; bank: string; note: string; tx_date: string };

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD, local time
const peso = (n: number) => "₱" + n.toLocaleString("en-PH", { maximumFractionDigits: 2 });
const box = { background: "#fff", color: "#0b1b4a", border: "1px solid #e2ecf8", borderRadius: 18, padding: 16, marginBottom: 12 };
const field = { width: "100%", padding: 11, marginTop: 8, borderRadius: 10, border: "1px solid #cbd5e1", background: "#fff", color: "#0b1b4a" };
const btn = { padding: "10px 16px", marginTop: 8, border: 0, borderRadius: 10, background: "#0866f2", color: "#fff", fontWeight: 600 };

export default function KivoMoney({ supabase }: { supabase: any }) {
  const [rows, setRows] = useState<Tx[]>([]);
  const [form, setForm] = useState({ kind: "expense", amount: "", bank: "GCash", note: "", tx_date: today() });
  const [budget, setBudget] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("kivo_transactions").select("*").order("tx_date", { ascending: false });
    if (error) return setError(error.message);
    setError("");
    setRows(data.map((r: Tx) => ({ ...r, amount: Number(r.amount) })));
  }, [supabase]);

  useEffect(() => {
    load();
    try { setBudget(Number(localStorage.getItem("kivo-budget")) || 0); } catch {}
  }, [load]);

  const run = async (query: PromiseLike<{ error: any }>) => {
    const { error } = await query;
    if (error) return setError(error.message);
    await load();
  };

  const add = async () => {
    const amount = Number(form.amount);
    if (!(amount > 0) || !form.tx_date) return setError("Enter an amount above 0 and a date.");
    await run(supabase.from("kivo_transactions").insert({ ...form, amount }));
    setForm({ ...form, amount: "", note: "" });
  };

  const sum = (list: Tx[]) => list.reduce((t, r) => t + r.amount, 0);
  const month = today().slice(0, 7);
  const spent = sum(rows.filter(r => r.kind === "expense" && r.tx_date.startsWith(month)));
  const balance = sum(rows.filter(r => r.kind === "income")) - sum(rows.filter(r => r.kind === "expense"));

  // Assistant: reminders worked out from the user's own records
  const soon = new Date(Date.now() + 3 * 864e5).toLocaleDateString("en-CA");
  const tips: string[] = rows
    .filter(r => r.kind === "bill" && r.tx_date <= soon)
    .map(r => `${r.note || "A bill"} (${peso(r.amount)}) ${r.tx_date < today() ? "is overdue" : r.tx_date === today() ? "is due today" : "is due on " + r.tx_date}.`);
  if (budget && spent >= budget) tips.push(`You’ve reached your monthly budget of ${peso(budget)}.`);
  else if (budget && spent >= budget * 0.8) tips.push(`Heads up: you’ve used ${Math.round((spent / budget) * 100)}% of your budget.`);
  if (!rows.some(r => r.kind !== "bill" && r.tx_date === today())) tips.push("No income or expense logged today. Add one so your balance stays right.");
  if (!tips.length) tips.push("You’re all caught up. Nice work!");

  const set = (k: string) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div style={{ maxWidth: 420, margin: "auto" }}>
      <div style={{ ...box, background: "#0866f2", color: "#fff" }}>Available balance<h2>{peso(balance)}</h2></div>

      <div style={{ ...box, background: "#eaf8ff" }} aria-live="polite">
        <strong>🐦 KIVO assistant</strong>
        {tips.map(t => <p key={t}>{t}</p>)}
        <input style={field} type="number" aria-label="Monthly budget" placeholder="Set monthly budget" value={budget || ""}
          onChange={e => { const v = Number(e.target.value); setBudget(v); try { localStorage.setItem("kivo-budget", String(v)); } catch {} }} />
      </div>

      <div style={box}>
        <strong>Add transaction</strong>
        <select style={field} aria-label="Type" value={form.kind} onChange={set("kind")}>
          <option value="expense">Expense</option><option value="income">Income</option><option value="bill">Bill to pay</option>
        </select>
        <input style={field} type="number" inputMode="decimal" aria-label="Amount" placeholder="Amount (₱)" value={form.amount} onChange={set("amount")} />
        <select style={field} aria-label="Bank or wallet" value={form.bank} onChange={set("bank")}>
          {Object.entries(BANKS).map(([group, list]) => (
            <optgroup key={group} label={group}>{list.map(b => <option key={b}>{b}</option>)}</optgroup>
          ))}
        </select>
        <input style={field} aria-label="Note" placeholder="Note, e.g. Meralco" value={form.note} onChange={set("note")} />
        <input style={field} type="date" aria-label="Date or due date" value={form.tx_date} onChange={set("tx_date")} />
        <button style={btn} onClick={add}>Save</button>
        {error && <p role="alert" style={{ color: "#b91c1c" }}>{error}</p>}
      </div>

      <div style={box}>
        <strong>Transactions</strong>
        {!rows.length && <p>No transactions yet. Add your first one.</p>}
        {rows.map(r => (
          <div key={r.id} style={{ borderTop: "1px solid #e2ecf8", padding: "10px 0" }}>
            <b>{r.kind === "income" ? "+" : r.kind === "expense" ? "−" : "Due "}{peso(r.amount)}</b> {r.note}
            <div style={{ color: "#64748b" }}>{r.bank}, {r.tx_date}</div>
            {r.kind === "bill" && <button style={btn} onClick={() => run(supabase.from("kivo_transactions").update({ kind: "expense", tx_date: today() }).eq("id", r.id))}>Mark paid</button>}{" "}
            <button style={{ ...btn, background: "#eaf2ff", color: "#0866f2" }} onClick={() => run(supabase.from("kivo_transactions").delete().eq("id", r.id))}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

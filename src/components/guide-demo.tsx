/** A worked example for each guide step, using sample data. */
type Demo = { how: string; fields: [label: string, value: string][]; result: string };

const DEMOS: Record<string, Demo> = {
  'Wallets & Banks': { how: 'Tap Add, fill this in, then save.', fields: [['Name', 'GCash'], ['Type', 'E-wallet'], ['Opening balance', '₱2,500']], result: 'GCash now shows ₱2,500.' },
  Transactions: { how: 'Tap Add and record what you spent or received.', fields: [['Type', 'Expense'], ['Description', 'Groceries'], ['Amount', '₱850']], result: 'Your expenses go up by ₱850.' },
  Categories: { how: 'Tap Add to make your own category.', fields: [['Name', 'Pet food'], ['Kind', 'Expense']], result: 'You can now pick “Pet food”.' },
  Budgets: { how: 'Tap Add and set a monthly limit.', fields: [['Category', 'Food'], ['Monthly limit', '₱5,000']], result: 'Spend ₱1,000 and the bar shows 20%.' },
  'Savings Goals': { how: 'Tap Add and name your goal.', fields: [['Goal', 'Travel'], ['Target', '₱50,000'], ['Saved so far', '₱10,000']], result: 'You are 20% there.' },
  'Debts, Bills & Recurring': { how: 'Open Bills, then tap Add.', fields: [['Name', 'Internet'], ['Amount', '₱1,500'], ['Repeats', 'Monthly']], result: 'The bill and its due date are tracked.' },
  'Business profile': { how: 'In Settings, type the business name.', fields: [['New business name', 'Ana’s Store']], result: 'Switch to Business to use it.' },
  'Invoices & Payables': { how: 'Add a customer first, then an invoice.', fields: [['Customer', 'Juan Cruz'], ['Invoice number', 'INV-001'], ['Total amount', '₱3,000']], result: 'Juan owes you ₱3,000.' },
  'Customers & Suppliers': { how: 'Tap Add to save a contact.', fields: [['Name', 'Juan Cruz'], ['Phone', '0917 000 0000']], result: 'Pick this contact on invoices.' },
};

export function GuideDemo({ title }: { title: string }) {
  const demo = DEMOS[title.replace(/^\d+\.\s*/, '')];
  if (!demo) return null;
  return (
    <div key={title} className="hero mb-2 rounded-2xl border border-line bg-[#f7faff] p-3 text-left text-xs">
      <p className="mb-2 font-bold text-brand">Example: {demo.how}</p>
      <div className="space-y-1.5">
        {demo.fields.map(([label, value]) => (
          <p key={label} className="flex justify-between gap-3 rounded-lg border border-line bg-white px-3 py-1.5"><span className="text-slate-500">{label}</span><b>{value}</b></p>
        ))}
      </div>
      <p className="mt-2 font-semibold">✓ {demo.result}</p>
    </div>
  );
}

import { peso, pct } from './money';
import { nice, today } from './dates';

export type Field = {
  name: string; label: string; type: 'text' | 'money' | 'date' | 'select' | 'checkbox' | 'email';
  required?: boolean; options?: [string, string][]; initial?: string | number | boolean;
  /** load options from a table in the same workspace */
  from?: { table: string; match?: Record<string, string> };
  min?: number;
};
export type Entity = {
  title: string; table: string; view?: string; order: string; premium?: boolean;
  scope?: 'business'; filter?: Record<string, string>; fixed?: Record<string, string>;
  select?: string; fields: Field[];
  title_of: (r: any) => string; sub?: (r: any) => string; right?: (r: any) => string; progress?: (r: any) => number;
  action?: 'pay-bill' | 'pay-invoice' | 'pay-debt';
};

const money = (name: string, label: string, min = 0.01): Field => ({ name, label, type: 'money', required: true, min });
const text = (name: string, label: string, required = true): Field => ({ name, label, type: 'text', required });
const date = (name: string, label: string, required = true): Field => ({ name, label, type: 'date', required, initial: required ? today() : '' });
const pick = (name: string, label: string, options: [string, string][]): Field => ({ name, label, type: 'select', required: true, options, initial: options[0][0] });
const expenseCat: Field = { name: 'category_id', label: 'Category', type: 'select', from: { table: 'categories', match: { kind: 'expense' } } };
const freq: [string, string][] = [['monthly', 'Monthly'], ['weekly', 'Weekly'], ['yearly', 'Yearly']];

const contacts = (type: 'customer' | 'supplier', title: string): Entity => ({
  title, table: 'contacts', order: 'name', scope: 'business', filter: { type }, fixed: { type },
  fields: [text('name', 'Name'), { name: 'email', label: 'Email', type: 'email' }, text('phone', 'Phone', false), text('notes', 'Notes', false)],
  title_of: r => r.name, sub: r => [r.email, r.phone].filter(Boolean).join(' · '),
});
const invoices = (direction: 'receivable' | 'payable', title: string): Entity => ({
  title, table: 'invoices', view: 'invoice_status', order: 'due_date', scope: 'business', filter: { direction }, fixed: { direction }, action: 'pay-invoice',
  fields: [
    { name: 'contact_id', label: direction === 'receivable' ? 'Customer' : 'Supplier', type: 'select', required: true, from: { table: 'contacts', match: { type: direction === 'receivable' ? 'customer' : 'supplier' } } },
    text('number', 'Invoice number'), date('issue_date', 'Issue date'), date('due_date', 'Due date'), money('total', 'Total amount'), text('notes', 'Notes', false),
  ],
  title_of: r => `${r.number} · ${r.contact_name}`, sub: r => `${String(r.status).toUpperCase()} · due ${nice(r.due_date)} · total ${peso(r.total)}`,
  right: r => peso(r.balance), progress: r => pct(Number(r.paid), Number(r.total)),
});

export const entities: Record<string, Entity> = {
  accounts: {
    title: 'Wallets & Bank Accounts', table: 'accounts', view: 'account_balances', order: 'created_at',
    fields: [text('name', 'Name'), pick('type', 'Type', [['cash', 'Cash'], ['bank', 'Bank'], ['ewallet', 'E-wallet'], ['savings', 'Savings'], ['credit', 'Credit card']]),
      { name: 'opening_balance', label: 'Opening balance (negative if owed)', type: 'money', required: true, initial: 0 }],
    title_of: r => r.name, sub: r => r.type, right: r => peso(r.balance),
  },
  categories: {
    title: 'Categories', table: 'categories', order: 'name',
    fields: [text('name', 'Name'), pick('kind', 'Kind', [['expense', 'Expense'], ['income', 'Income']])],
    title_of: r => r.name, sub: r => r.kind,
  },
  budgets: {
    title: 'Monthly Budgets', table: 'budgets', order: 'amount', select: '*, categories(name)',
    fields: [{ ...expenseCat, required: true }, money('amount', 'Monthly limit')],
    title_of: r => r.categories?.name ?? 'Budget', sub: r => `${peso(r.spent)} spent this month`, right: r => peso(r.amount), progress: r => pct(r.spent, Number(r.amount)),
  },
  goals: {
    title: 'Savings Goals', table: 'goals', order: 'name',
    fields: [text('name', 'Goal'), money('target', 'Target'), money('saved', 'Saved so far', 0), date('target_date', 'Target date', false)],
    title_of: r => r.name, sub: r => `${peso(r.saved)} of ${peso(r.target)}${r.target_date ? ' · by ' + nice(r.target_date) : ''}`,
    right: r => pct(Number(r.saved), Number(r.target)) + '%', progress: r => pct(Number(r.saved), Number(r.target)),
  },
  debts: {
    title: 'Debts', table: 'debts', view: 'debt_status', order: 'created_at', premium: true, action: 'pay-debt',
    fields: [text('name', 'Name'), pick('direction', 'Type', [['i_owe', 'I owe'], ['owed_to_me', 'Owed to me']]), money('principal', 'Amount'), date('due_date', 'Due date', false)],
    title_of: r => r.name, sub: r => `${r.direction === 'i_owe' ? 'I owe' : 'Owed to me'} · paid ${peso(r.paid)} of ${peso(r.principal)}`,
    right: r => peso(r.balance), progress: r => pct(Number(r.paid), Number(r.principal)),
  },
  bills: {
    title: 'Bills & Subscriptions', table: 'bills', order: 'next_due', premium: true, action: 'pay-bill',
    fields: [text('name', 'Name'), money('amount', 'Amount'), expenseCat, pick('frequency', 'Repeats', [...freq, ['once', 'One time']]), date('next_due', 'Next due date'), { name: 'is_subscription', label: 'This is a subscription', type: 'checkbox' }],
    title_of: r => r.name, sub: r => r.is_paid ? 'Paid' : `Due ${nice(r.next_due)} · ${r.frequency}${r.is_subscription ? ' · subscription' : ''}`, right: r => peso(r.amount),
  },
  recurring: {
    title: 'Recurring Transactions', table: 'recurring', order: 'next_date', premium: true,
    fields: [pick('type', 'Type', [['expense', 'Expense'], ['income', 'Income']]), money('amount', 'Amount'), text('description', 'Description'),
      { name: 'account_id', label: 'Account', type: 'select', required: true, from: { table: 'accounts' } },
      { name: 'category_id', label: 'Category (same type)', type: 'select', from: { table: 'categories' } },
      pick('frequency', 'Repeats', freq), date('start_date', 'Starts on'), { name: 'active', label: 'Active', type: 'checkbox', initial: true }],
    title_of: r => r.description || r.type, sub: r => `${r.frequency} · next ${nice(r.next_date)}${r.active ? '' : ' · paused'}`, right: r => (r.type === 'income' ? '+' : '-') + peso(r.amount),
  },
  customers: contacts('customer', 'Customers'),
  suppliers: contacts('supplier', 'Suppliers'),
  receivables: invoices('receivable', 'Accounts Receivable & Invoices'),
  payables: invoices('payable', 'Accounts Payable'),
};

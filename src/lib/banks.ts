import { db } from './supabase/client';
import { q } from './useData';

/** [account type, group label, names] */
export const BANK_GROUPS: [string, string, string[]][] = [
  ['cash', 'Cash', ['Cash']],
  ['ewallet', 'E-wallets', ['GCash', 'Maya', 'ShopeePay', 'GrabPay', 'Coins.ph', 'PalawanPay']],
  ['bank', 'Digital banks', ['GoTyme', 'MariBank', 'Tonik', 'UNObank', 'UnionDigital', 'Maya Bank']],
  ['bank', 'Banks', ['AUB', 'Bank of Commerce', 'BDO', 'BPI', 'China Bank', 'CIMB', 'DBP', 'EastWest', 'HSBC', 'Landbank', 'Maybank', 'Metrobank', 'PBCOM', 'PNB', 'PSBank', 'RCBC', 'Security Bank', 'UnionBank']],
  ['bank', 'Other', ['Rural bank / other']],
];

/** A picked value like "new:bank:BDO" becomes a real account id, creating the account only if needed. */
export async function accountId(value: unknown, workspaceId: string) {
  if (typeof value !== 'string' || !value.startsWith('new:')) return value;
  const [, type, name] = value.split(':');
  const found = await q<{ id: string }[]>(db().from('accounts').select('id').eq('workspace_id', workspaceId).eq('name', name).limit(1));
  if (found.length) return found[0].id;
  const made = await q<{ id: string }>(db().from('accounts').insert({ workspace_id: workspaceId, name, type }).select('id').single());
  return made.id;
}

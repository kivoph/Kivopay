import { ArrowLeftRight, Banknote, Briefcase, Car, House, ShoppingCart, Store, Users, Utensils, Zap, ArrowDown, ArrowUp } from 'lucide-react';
import { cn } from '@/lib/utils';

const MATCH: [RegExp, typeof Car][] = [
  [/grocer/i, ShoppingCart], [/food|meal|dining/i, Utensils], [/salary|wage/i, Banknote], [/transport|fuel|fare/i, Car],
  [/utilit|electric|water|internet/i, Zap], [/rent|home/i, House], [/payroll/i, Users], [/sales|goods/i, Store], [/service|side/i, Briefcase],
];
export function IconBubble({ icon: Icon, className, size = 18 }: { icon: typeof Car; className?: string; size?: number }) {
  return <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light text-brand', className)}><Icon size={size} strokeWidth={2.4} /></span>;
}
export function TxnIcon({ type, category }: { type: string; category?: string }) {
  const hit = MATCH.find(([re]) => re.test(category ?? ''));
  return <IconBubble icon={type === 'transfer' ? ArrowLeftRight : hit ? hit[1] : type === 'income' ? ArrowUp : ArrowDown} />;
}

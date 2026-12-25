import { BarChart3, Briefcase, FileText, House, PieChart, Target, Users, Wallet } from 'lucide-react';
import { K } from '@/components/brand';
import KivoFloat from '../../components/kivo-float';

function Phone({ android, label, children }: { android?: boolean; label: string; children: React.ReactNode }) {
  return (
    <figure className="shrink-0 snap-center">
      <div className={'relative h-[560px] w-[270px] border-[7px] border-[#14161c] bg-[#f7faff] shadow-2xl ' + (android ? 'rounded-[1.8rem]' : 'rounded-[3rem]')}>
        <span className={'absolute left-1/2 -translate-x-1/2 bg-[#14161c] ' + (android ? 'top-2 h-3.5 w-3.5 rounded-full' : 'top-2 h-6 w-20 rounded-full')} />
        <div className="flex h-full flex-col px-3 pb-3 pt-10 text-navy">
          <div className="mb-3 flex items-center justify-between"><K className="h-7" /><span className="text-xs text-slate-500">{android ? 'Business' : 'Personal'}</span></div>
          <div className="flex-1 space-y-2.5 overflow-hidden">{children}</div>
          <div className="flex justify-around border-t border-line pt-2 text-brand"><House size={19} /><Wallet size={19} /><PieChart size={19} /><BarChart3 size={19} /></div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm font-semibold">{label}</figcaption>
    </figure>
  );
}

const Balance = ({ title, amount }: { title: string; amount: string }) => (
  <div className="rounded-2xl bg-brand p-4 text-white">
    <p className="text-xs opacity-80">{title}</p>
    <p className="text-2xl font-bold">{amount}</p>
  </div>
);

const Row = ({ Icon, name, value }: { Icon: typeof Wallet; name: string; value: string }) => (
  <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5 text-xs">
    <Icon size={17} className="text-brand" /><span className="flex-1">{name}</span><b>{value}</b>
  </div>
);

const Bar = ({ name, percent }: { name: string; percent: number }) => (
  <div className="rounded-xl border border-line bg-white p-3 text-xs">
    <p className="mb-1.5 flex justify-between"><span>{name}</span><b>{percent}%</b></p>
    <div className="h-2 rounded-full bg-brand-light"><div className="h-2 rounded-full bg-brand" style={{ width: percent + '%' }} /></div>
  </div>
);

export function Phones() {
  return (
    <div className="flex snap-x snap-mandatory gap-6 overflow-x-auto px-2 py-6 sm:justify-center">
      <KivoFloat>
        <Phone label="iPhone">
          <Balance title="Available balance" amount="₱45,800" />
          <Row Icon={Wallet} name="Income this month" value="₱60,000" />
          <Row Icon={PieChart} name="Expenses" value="₱14,200" />
          <Bar name="Monthly budget" percent={65} />
          <Bar name="Save for Travel" percent={20} />
          <Row Icon={Target} name="Savings" value="₱10,000" />
        </Phone>
      </KivoFloat>
      <KivoFloat delay={2.5}>
        <Phone android label="Android">
          <Balance title="Business balance" amount="₱128,350" />
          <Row Icon={Briefcase} name="Business profiles" value="2" />
          <Row Icon={FileText} name="Unpaid invoices" value="₱18,500" />
          <Row Icon={Wallet} name="Payables" value="₱6,200" />
          <Row Icon={Users} name="Contacts" value="24" />
          <Row Icon={BarChart3} name="Profit this month" value="₱32,400" />
        </Phone>
      </KivoFloat>
    </div>
  );
}
  


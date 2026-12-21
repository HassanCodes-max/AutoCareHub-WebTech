import { CheckCircle2 } from 'lucide-react';
import { TAGLINE } from '../../utils/constants';
import { useBranding } from '../../context/BrandingContext';

const points = ['All your vehicles in one dashboard', 'Automatic service reminders', 'Expense reports with charts', 'AI maintenance assistant'];

export default function AuthShell({ title, subtitle, children }) {
  const { heroImageUrl } = useBranding();
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-900 lg:block">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative flex h-full flex-col justify-center px-12 xl:px-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-500">AutoCare Hub</p>
          <h2 className="mt-3 text-4xl font-extrabold leading-tight text-white">{TAGLINE}</h2>
          <ul className="mt-8 space-y-4">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-slate-200">
                <CheckCircle2 className="h-5 w-5 text-brand-500" /> {p}
              </li>
            ))}
          </ul>
          {heroImageUrl && (
            <img src={heroImageUrl} alt="" className="mt-10 aspect-[16/9] w-full max-w-md rounded-2xl border border-white/10 object-cover shadow-pop" />
          )}
        </div>
      </div>
      <div className="flex items-center justify-center bg-page px-4 py-12 sm:px-6">
        <div className="w-full max-w-md">
          <div className="card p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

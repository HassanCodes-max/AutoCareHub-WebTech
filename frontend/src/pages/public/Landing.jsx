import {
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Car,
  CheckCircle2,
  Fuel,
  Gauge,
  MapPin,
  ShieldCheck,
  Sparkles,
  Wrench,
  Receipt,
  CalendarClock,
  AlertOctagon,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { TAGLINE } from '../../utils/constants';
import { useBranding } from '../../context/BrandingContext';

const features = [
  { icon: Car, title: 'Vehicle Management', text: 'Keep every car, SUV and motorcycle in one garage with mileage, fuel type and purchase details.' },
  { icon: Wrench, title: 'Service Records', text: 'Log oil changes, brake jobs and repairs with parts, labour costs and workshop details.' },
  { icon: Receipt, title: 'Expense Tracking', text: 'Record fuel, insurance and registration costs and see where your money goes each month.' },
  { icon: Bell, title: 'Smart Reminders', text: 'Date and mileage-based reminders flag services as upcoming, due soon or overdue.' },
  { icon: MapPin, title: 'Provider Directory', text: 'Find mechanics, tyre shops and battery specialists by service category and city.' },
  { icon: Bot, title: 'AI Care Assistant', text: 'Ask questions about your own vehicle and get suggestions based on its real service history.' },
  { icon: BarChart3, title: 'Reports & Charts', text: 'Monthly and yearly summaries, category breakdowns and vehicle-to-vehicle comparisons.' },
  { icon: ShieldCheck, title: 'Secure Accounts', text: 'Encrypted passwords, token-based sessions and strict per-user data ownership.' },
];

const steps = [
  { n: '01', title: 'Add your vehicles', text: 'Create an account and register each vehicle with its current odometer reading.' },
  { n: '02', title: 'Log services and expenses', text: 'Every maintenance record updates history, mileage and expense reports automatically.' },
  { n: '03', title: 'Stay ahead of maintenance', text: 'Follow reminders on your dashboard and ask the AI assistant what to schedule next.' },
];

function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-brand-500/25 via-info-500/10 to-transparent blur-2xl" />
      <div className="relative rounded-2xl border border-white/10 bg-navy-800/80 p-4 shadow-pop backdrop-blur">
        <div className="mb-4 flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="ml-3 text-[11px] text-slate-400">Example dashboard</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            ['Vehicles', '3', Car],
            ['Services', '18', Wrench],
            ['This month', 'Rs 24k', Receipt],
          ].map(([label, value, Icon]) => (
            <div key={label} className="rounded-xl bg-surface p-3">
              <Icon className="h-4 w-4 text-brand-600" />
              <p className="mt-2 text-[11px] text-muted">{label}</p>
              <p className="text-base font-bold text-heading">{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 rounded-xl bg-surface p-4">
          <p className="text-xs font-semibold text-heading">Monthly expenses</p>
          <div className="mt-3 flex h-24 items-end gap-2">
            {[40, 62, 35, 80, 55, 70, 48, 90].map((h, i) => (
              <div key={i} className="flex-1 rounded-t bg-brand-500" style={{ height: `${h}%`, opacity: i === 7 ? 1 : 0.55 }} />
            ))}
          </div>
        </div>
        <div className="mt-3 space-y-2 rounded-xl bg-surface p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-medium text-heading">
              <AlertOctagon className="h-4 w-4 text-danger-500" /> Oil change
            </span>
            <span className="rounded-full bg-danger-50 px-2 py-0.5 font-semibold text-danger-700">Overdue</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-medium text-heading">
              <CalendarClock className="h-4 w-4 text-warning-500" /> Insurance renewal
            </span>
            <span className="rounded-full bg-warning-50 px-2 py-0.5 font-semibold text-warning-700">Due soon</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Admin-uploaded vehicle photo (Admin > Settings); the illustrated preview is the default.
function HeroPhoto({ src }) {
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-brand-500/25 via-info-500/10 to-transparent blur-2xl" aria-hidden="true" />
      <img src={src} alt="A well-maintained vehicle" className="relative aspect-[16/10] w-full rounded-2xl border border-white/10 object-cover shadow-pop" />
    </div>
  );
}

export default function Landing() {
  const { heroImageUrl } = useBranding();
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-semibold text-brand-500">
              <Sparkles className="h-3.5 w-3.5" /> Now with an AI Vehicle Care Assistant
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              Never miss a service.
              <br />
              <span className="text-brand-500">Know every rupee</span> your vehicle costs.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              AutoCare Hub brings your vehicles, maintenance history, expenses, reminders and trusted workshops together in one
              dashboard. {TAGLINE}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button to="/register" size="lg" className="group">
                Create free account <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
              <Button to="/login" size="lg" variant="secondary" className="border-white/20 bg-white/5 text-white hover:bg-white/10">
                Log in
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
              {['Multiple vehicles', 'Mileage reminders', 'Expense reports'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-brand-500" /> {t}
                </li>
              ))}
            </ul>
          </div>
          {heroImageUrl ? <HeroPhoto src={heroImageUrl} /> : <HeroPreview />}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-16 bg-page py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">Everything in one place</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Built for real vehicle owners</h2>
            <p className="mt-4 text-muted">Eight connected modules that share the same data, so one entry updates every screen.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6 transition-shadow hover:shadow-card-hover">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-brand-500 dark:bg-navy-100">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-16 bg-surface py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-600">How it works</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Up and running in three steps</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-line p-6">
                <span className="text-4xl font-extrabold text-brand-500/25" aria-hidden="true">{s.n}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI assistant */}
      <section id="assistant" className="scroll-mt-16 bg-navy-900 py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-500">AI Vehicle Care Assistant</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">Answers based on your vehicle, not guesswork</h2>
            <p className="mt-4 leading-relaxed text-slate-300">
              The assistant reads the selected vehicle's mileage, service history and pending reminders from your account before
              answering, so its suggestions fit your car.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-200">
              {[
                'Maintenance suggestions based on current mileage',
                'Plain-language explanations of dashboard warning lights',
                'Summaries of service history and spending',
                'Recommendations for what to schedule next',
              ].map((t) => (
                <li key={t} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs text-slate-400">
              AI suggestions are informational and never replace an inspection by a qualified mechanic.
            </p>
          </div>
          <div className="space-y-4 rounded-2xl border border-white/10 bg-navy-800 p-5 shadow-pop" aria-hidden="true">
            <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-brand-500 px-4 py-3 text-sm text-navy-950">
              What service should I schedule next for my Corolla?
            </div>
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-brand-500">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-tl-md bg-surface px-4 py-3 text-sm text-ink">
                <p className="font-semibold text-heading">Based on your records:</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
                  <li>Your last oil change was about 2,500 km ago, so the next one is due soon.</li>
                  <li>Your inspection noted rear tyres at 40% tread; plan a replacement around 87,000 km.</li>
                </ul>
              </div>
            </div>
            <p className="text-center text-[11px] text-slate-400">Example conversation</p>
          </div>
        </div>
      </section>

      {/* Vehicles & expenses */}
      <section className="bg-page py-20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="card p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Gauge className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-bold">Your whole garage at a glance</h3>
            <p className="mt-3 text-muted">
              Vehicle cards show mileage, last service, total spend and reminder alerts. Open a vehicle to see its full timeline of
              services, costs by category and upcoming work.
            </p>
            <Button to="/register" variant="secondary" className="mt-6">
              Add your first vehicle <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="card p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-info-50 text-info-700">
              <Fuel className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-bold">Expenses that add up correctly</h3>
            <p className="mt-3 text-muted">
              Maintenance costs flow into your expense reports automatically, with no double counting. Compare months, categories and
              vehicles with interactive charts.
            </p>
            <Button to="/register" variant="secondary" className="mt-6">
              Start tracking expenses <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-surface py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Take control of your vehicle maintenance</h2>
          <p className="mx-auto mt-4 max-w-xl text-muted">Create an account, add your vehicles and let AutoCare Hub keep track of the rest.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button to="/register" size="lg">
              Get started free
            </Button>
            <Button to="/about" size="lg" variant="secondary">
              Learn about the project
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

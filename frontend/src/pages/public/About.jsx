import { Bot, Database, GraduationCap, Layers, Server, ShieldCheck, Users } from 'lucide-react';
import Button from '../../components/ui/Button';

const team = [
  { name: 'Mudasir Ahmed', id: '240201031', role: 'Team Lead', modules: ['User Authentication & Profile', 'Vehicle Management', 'Admin Panel'] },
  { name: 'M. Hamza Tariq', id: '240201055', role: 'Developer', modules: ['Maintenance & Service Records', 'Expense Tracking & Reports', 'Reminders & Dashboard'] },
  { name: 'Hassan Ali', id: '240201075', role: 'Developer', modules: ['Service Provider Directory', 'AI Vehicle Care Assistant'] },
];

const stack = [
  { icon: Layers, title: 'Frontend', text: 'React, Vite, Tailwind CSS, React Router, Axios, Recharts' },
  { icon: Server, title: 'Backend', text: 'Node.js, Express REST API, JWT authentication, input validation' },
  { icon: Database, title: 'Database', text: 'MongoDB with Mongoose models, references and indexes' },
  { icon: Bot, title: 'AI', text: 'Google Gemini (or OpenAI) called only from the server' },
  { icon: ShieldCheck, title: 'Security', text: 'bcrypt password hashing, role-based access, rate limiting' },
];

export default function About() {
  return (
    <>
      <section className="bg-navy-900 py-16">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-500">
            <GraduationCap className="h-4 w-4" /> University semester project
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white">About AutoCare Hub</h1>
          <p className="mt-4 text-slate-300">
            AutoCare Hub is a vehicle maintenance and service management platform built with the MERN stack by Team AutoSync for the
            Web Technologies course (5th semester, CS-05-A), Department of Computing, Institute of Space Technology, Islamabad.
          </p>
        </div>
      </section>

      <section className="bg-page py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card p-7">
              <h2 className="text-xl font-bold">The problem</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                Most owners keep service history on paper receipts or in memory. Oil changes get delayed, warranty and resale records
                are lost, and nobody knows what a vehicle actually costs to run.
              </p>
            </div>
            <div className="card p-7">
              <h2 className="text-xl font-bold">Our solution</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                One dashboard for vehicles, service records, expenses and reminders, a directory of service providers, and an AI
                assistant that gives maintenance guidance using each vehicle's real data.
              </p>
            </div>
          </div>

          <h2 className="mt-16 text-center text-2xl font-bold">Technology</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {stack.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-5">
                <Icon className="h-6 w-6 text-brand-600" />
                <p className="mt-3 font-semibold text-navy-900">{title}</p>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-16 flex items-center justify-center gap-2 text-center text-2xl font-bold">
            <Users className="h-6 w-6 text-brand-600" /> Team AutoSync
          </h2>
          <p className="mt-2 text-center text-sm text-muted">Instructor: Mr. Mian Muhammad Talha</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {team.map((m) => (
              <div key={m.id} className="card p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-900 text-sm font-bold text-white">
                    {m.name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .replace('.', '')}
                  </span>
                  <div>
                    <p className="font-semibold text-navy-900">{m.name}</p>
                    <p className="text-xs text-muted">
                      {m.id} · {m.role}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 space-y-1.5 text-sm text-muted">
                  {m.modules.map((mod) => (
                    <li key={mod} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /> {mod}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Button to="/register" size="lg">
              Try AutoCare Hub
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

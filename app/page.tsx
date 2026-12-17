import Link from "next/link";
import {
  ArrowUpRight,
  Bot,
  CircleDollarSign,
  GraduationCap,
  PiggyBank,
  Receipt,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="home-canvas max-w-6xl animate-fade-up">
      <section className="grid gap-10 py-4 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:py-10">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-mint bg-sand/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-moss">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,.12)]" />
            Your money, in motion
          </div>
          <h1 className="max-w-3xl font-display text-5xl leading-[0.98] tracking-tight text-moss sm:text-7xl">
            Make every rupee tell a better story.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-clay sm:text-lg">
            Wealth turns the messy middle of student life into a clear next move:
            see what is happening, find what you are missing, and build what comes next.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-lg bg-moss px-5 py-3.5 font-semibold text-paper shadow-lg shadow-moss/15 transition hover:-translate-y-0.5 hover:shadow-xl">
              Open your cockpit <ArrowUpRight size={17} />
            </Link>
            <Link href="/ai-coach" className="inline-flex items-center gap-2 rounded-lg border border-mint bg-sand px-5 py-3.5 font-semibold text-ink transition hover:border-moss hover:text-moss">
              <Bot size={17} /> Ask your coach
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium uppercase tracking-[0.14em] text-clay">
            <span className="flex items-center gap-2"><CircleDollarSign size={15} className="text-emerald-500" /> Clarity first</span>
            <span className="flex items-center gap-2"><Sparkles size={15} className="text-amber-500" /> Built for real life</span>
          </div>
        </div>

        <div className="relative lg:pl-4">
          <div className="absolute -inset-5 rounded-[2rem] bg-emerald-400/10 blur-3xl" />
          <div className="relative overflow-hidden rounded-[1.5rem] border border-mint bg-sand p-5 shadow-[0_24px_70px_rgba(15,23,42,.12)] sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-clay">August pulse</p>
                <p className="mt-2 font-display text-4xl text-ink">₹18,420</p>
                <p className="mt-1 text-sm text-emerald-600">₹2,180 ahead of your plan</p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-500/10"><TrendingUp size={22} /></div>
            </div>
            <div className="mt-7 flex h-28 items-end gap-2 border-b border-mint pb-0">
              {[38, 54, 46, 72, 58, 82, 68, 92, 78, 100, 84, 108].map((height, index) => (
                <div key={index} className={`pulse-bar flex-1 rounded-t-sm ${index > 8 ? "bg-moss" : "bg-emerald-200 dark:bg-emerald-500/35"}`} style={{ height: `${height}%`, animationDelay: `${index * 45}ms` }} />
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3">
              <Metric label="Spent" value="₹12.8k" />
              <Metric label="Saved" value="₹4.2k" />
              <Metric label="Runway" value="14 days" />
            </div>
            <div className="mt-6 rounded-xl bg-paper p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-amber-100 p-2 text-amber-700 dark:bg-amber-400/10 dark:text-amber-400"><Target size={17} /></div>
                <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink">Your small win</p><p className="truncate text-xs text-clay">You are 68% through your savings goal.</p></div>
                <span className="text-sm font-bold text-moss">68%</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-mint"><div className="h-full w-[68%] rounded-full bg-amber-400" /></div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-mint py-8 lg:py-10">
        <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-clay">One app, more agency</p><h2 className="mt-1 font-display text-2xl text-ink">Choose your next move</h2></div><Link href="/dashboard" className="hidden text-sm font-semibold text-moss sm:flex sm:items-center sm:gap-1">See everything <ArrowUpRight size={15} /></Link></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ActionCard href="/transactions" icon={<Receipt size={19} />} title="Catch the drift" text="Spot patterns before they become habits." tone="mint" />
          <ActionCard href="/grants" icon={<GraduationCap size={19} />} title="Find free money" text="Surface grants matched to your story." tone="amber" />
          <ActionCard href="/savings" icon={<PiggyBank size={19} />} title="Make a little room" text="Turn a goal into a plan you can keep." tone="blue" />
          <ActionCard href="/ai-coach" icon={<Bot size={19} />} title="Get unstuck" text="Ask a better question about your money." tone="rose" />
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[11px] uppercase tracking-wider text-clay">{label}</p><p className="mt-1 text-sm font-bold text-ink">{value}</p></div>;
}

function ActionCard({ href, icon, title, text, tone }: { href: string; icon: React.ReactNode; title: string; text: string; tone: "mint" | "amber" | "blue" | "rose" }) {
  const tones = { mint: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400", amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400", blue: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400", rose: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400" };
  return <Link href={href} className="group rounded-xl border border-mint bg-sand p-4 transition hover:-translate-y-1 hover:border-moss hover:shadow-md"><div className={`mb-5 inline-flex rounded-lg p-2.5 ${tones[tone]}`}>{icon}</div><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold text-ink">{title}</h3><p className="mt-1 text-xs leading-relaxed text-clay">{text}</p></div><ArrowUpRight size={16} className="shrink-0 text-clay transition group-hover:text-moss" /></div></Link>;
}

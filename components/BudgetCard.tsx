export default function BudgetCard({
  label,
  value,
  sublabel,
  accent = false,
}: {
  label: string;
  value: string;
  sublabel?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`card rounded-2xl p-6 transition-shadow hover:-translate-y-0.5 ${
        accent ? "ring-2 ring-moss ring-offset-1" : ""
      }`}
    >
      <p className="text-xs uppercase tracking-wider text-clay font-semibold">{label}</p>
      <p className="font-display text-4xl text-ink mt-2">{value}</p>
      {sublabel && <p className="text-sm text-clay mt-1">{sublabel}</p>}
    </div>
  );
}

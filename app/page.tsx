import Link from "next/link";

export default function HomePage() {
  return (
    <div className="max-w-2xl mt-16 animate-fade-up">
      <div className="inline-block px-3 py-1 rounded-full bg-mint/50 text-moss text-xs font-semibold tracking-wide mb-6 border border-mint">
        NEW STANDARD
      </div>
      <h1 className="font-display text-6xl text-moss mb-6 leading-tight tracking-tight">
        Money, sorted for <span className="text-ink">student life.</span>
      </h1>
      <p className="text-clay text-lg mb-10 max-w-xl leading-relaxed">
        Track spending, find grants you actually qualify for, and build savings
        habits that stick — all in one place, beautifully designed.
      </p>
      <Link
        href="/dashboard"
        className="inline-block bg-moss text-sand px-8 py-3.5 rounded-lg font-medium shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all"
      >
        Go to dashboard
      </Link>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl p-5 border border-sand">
      <div className="skeleton h-3 w-20 rounded mb-3" />
      <div className="skeleton h-8 w-24 rounded" />
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex gap-4 p-3 border-t border-sand/60 items-center">
      <div className="skeleton h-4 w-20 rounded" />
      <div className="skeleton h-4 w-40 rounded" />
      <div className="skeleton h-5 w-16 rounded-full" />
      <div className="skeleton h-4 w-14 rounded ml-auto" />
    </div>
  );
}

export function SkeletonBlock({ className = "h-40" }: { className?: string }) {
  return <div className={`skeleton rounded-2xl w-full ${className}`} />;
}

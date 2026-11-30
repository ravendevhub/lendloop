"use client";

export function LoadingGrid() {
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-44 animate-pulse rounded-xl border border-stone-200 bg-white"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mt-5 rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
      <p className="text-sm font-medium text-stone-800">{title}</p>
      <p className="mt-1 text-xs text-stone-500">{subtitle}</p>
    </div>
  );
}

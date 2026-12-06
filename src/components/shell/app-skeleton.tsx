export function AppSkeleton() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 shrink-0 border-r border-line p-5 lg:block">
        <div className="skeleton mb-8 h-10 w-40 rounded-xl" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton mb-3 h-10 rounded-xl" />
        ))}
      </aside>
      <main className="flex-1 p-6">
        <div className="skeleton mb-6 h-12 w-72 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton mt-6 h-80 rounded-2xl" />
        <p className="sr-only">Loading the family…</p>
      </main>
    </div>
  );
}

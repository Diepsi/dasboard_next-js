export default function ImportsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat halaman impor">
      <div className="h-7 w-32 animate-pulse rounded-md bg-muted" />
      <div className="h-64 animate-pulse rounded-lg border bg-card" />
      <div className="rounded-lg border bg-card p-6">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="mb-3 h-10 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    </div>
  );
}

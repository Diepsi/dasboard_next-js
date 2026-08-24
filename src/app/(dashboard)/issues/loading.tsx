export default function IssuesLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat halaman isu">
      <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
      <div className="rounded-lg border bg-card p-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="mb-3 h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    </div>
  );
}

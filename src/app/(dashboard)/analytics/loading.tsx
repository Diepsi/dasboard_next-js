export default function AnalyticsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat halaman analitik">
      <div className="h-7 w-28 animate-pulse rounded-md bg-muted" />
      <div className="h-96 animate-pulse rounded-lg border bg-card" />
      <div className="h-72 animate-pulse rounded-lg border bg-card" />
    </div>
  );
}

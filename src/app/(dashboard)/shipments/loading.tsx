export default function ShipmentsLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat data pengiriman">
      <div className="h-7 w-36 animate-pulse rounded-md bg-muted" />
      <div className="rounded-lg border bg-card">
        <div className="flex gap-3 border-b p-6">
          <div className="h-9 w-full max-w-sm animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-44 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="space-y-3 p-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}

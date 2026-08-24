import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShipmentPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  searchParams: Record<string, string | undefined>;
}

function buildHref(
  baseParams: Record<string, string | undefined>,
  page: number
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(baseParams)) {
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/shipments?${query}` : "/shipments";
}

export function ShipmentPagination({
  page,
  totalPages,
  total,
  searchParams,
}: ShipmentPaginationProps) {
  if (totalPages <= 1) {
    return <p className="text-xs text-muted-foreground">Total {total} data</p>;
  }

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground">
        Halaman {page} dari {totalPages} · Total {total} data
      </p>
      <div className="flex items-center gap-1">
        <PageLink
          href={buildHref(searchParams, Math.max(1, page - 1))}
          disabled={page <= 1}
          label="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </PageLink>
        {pages.map((p, index) => (
          <span key={p} className="flex items-center">
            {index > 0 && p - pages[index - 1] > 1 ? (
              <span className="px-1 text-xs text-muted-foreground">…</span>
            ) : null}
            <Link
              href={buildHref(searchParams, p)}
              aria-current={p === page ? "page" : undefined}
              className={cn(
                "flex h-8 min-w-8 items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors",
                p === page
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent"
              )}
            >
              {p}
            </Link>
          </span>
        ))}
        <PageLink
          href={buildHref(searchParams, Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          label="Halaman berikutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </PageLink>
      </div>
    </div>
  );
}

function PageLink({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span
        className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-md border text-muted-foreground opacity-50"
        aria-disabled="true"
      >
        {children}
      </span>
    );
  }
  return (
    <Link
      href={href}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-md border transition-colors hover:bg-accent"
    >
      {children}
    </Link>
  );
}

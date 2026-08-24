import { Suspense } from "react";
import { MobileSidebar } from "@/components/layout/sidebar";
import { QuickSearch } from "@/components/layout/quick-search";
import { UserMenu } from "@/components/layout/user-menu";
import { Skeleton } from "@/components/ui/skeleton";

export function Header() {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:px-6">
      <MobileSidebar />
      <Suspense fallback={<Skeleton className="h-9 w-full max-w-xs" />}>
        <QuickSearch />
      </Suspense>
      <div className="ml-auto flex items-center gap-3">
        <UserMenu />
      </div>
    </header>
  );
}

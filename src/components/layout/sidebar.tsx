"use client";

import Link from "next/link";
import { Menu, PackageSearch } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { cn } from "@/lib/utils";

function BrandMark() {
  return (
    <Link href="/" className="flex items-center gap-2 px-6 py-5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <PackageSearch className="h-4.5 w-4.5" />
      </span>
      <span className="text-base font-semibold tracking-tight">LogiTrack</span>
    </Link>
  );
}

export function Sidebar({ className }: { className?: string }) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-card lg:flex",
        className
      )}
    >
      <BrandMark />
      <Separator />
      <div className="py-4">
        <SidebarNav />
      </div>
      <div className="mt-auto px-6 py-4">
        <p className="text-xs text-muted-foreground">© 2026 LogiTrack v1.0</p>
      </div>
    </aside>
  );
}

export function MobileSidebar() {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu navigasi">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0">
        <SheetHeader className="px-0 pt-4">
          <SheetTitle asChild>
            <div>
              <BrandMark />
            </div>
          </SheetTitle>
        </SheetHeader>
        <Separator />
        <div className="py-4">
          <SidebarNav />
        </div>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DASHBOARD_ROUTES } from "@/lib/constants";

const NAV_ICONS = {
  "/": LayoutDashboard,
  "/shipments": Truck,
  "/imports": FileSpreadsheet,
  "/issues": ClipboardList,
  "/analytics": BarChart3,
} as const;

interface SidebarNavProps {
  onNavigate?: () => void;
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Navigasi utama">
      {DASHBOARD_ROUTES.map((route) => {
        const Icon = NAV_ICONS[route.href];
        const isActive =
          route.href === "/" ? pathname === "/" : pathname.startsWith(route.href);

        return (
          <Link
            key={route.href}
            href={route.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {route.label}
          </Link>
        );
      })}
    </nav>
  );
}

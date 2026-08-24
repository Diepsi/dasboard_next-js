"use client";

import { LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const CURRENT_USER = {
  name: "Admin Utama",
  email: "admin@logistics.id",
  role: "ADMIN",
};

export function UserMenu() {
  const initials = CURRENT_USER.name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Menu profil pengguna"
        >
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs font-semibold">{initials}</AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>
          <p className="text-sm font-medium">{CURRENT_USER.name}</p>
          <p className="text-xs font-normal text-muted-foreground">{CURRENT_USER.email}</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Role: {CURRENT_USER.role}
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Settings className="mr-2 h-4 w-4" /> Pengaturan
        </DropdownMenuItem>
        <DropdownMenuItem disabled variant="destructive">
          <LogOut className="mr-2 h-4 w-4" /> Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

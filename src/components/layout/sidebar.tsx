"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Receipt,
  Upload,
  FolderOpen,
  Search,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: Receipt },
  { href: "/import", label: "Import CSV", icon: Upload },
  { href: "/categories", label: "Categories", icon: FolderOpen },
  { href: "/search", label: "Search", icon: Search },
];

function NavLinks({ onClick }: { onClick?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 p-4 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted text-foreground"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Desktop sidebar -- hidden below md */
export function Sidebar() {
  return (
    <aside className="hidden md:flex md:flex-col md:w-56 md:border-r md:bg-card md:shrink-0">
      <div className="p-4 border-b">
        <Link href="/" className="font-semibold text-lg">
          Spending Tracker
        </Link>
      </div>
      <NavLinks />
    </aside>
  );
}

/** Mobile hamburger menu -- visible below md */
export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(!open)}
        aria-label="Toggle menu"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {open && (
        <div className="absolute left-0 top-14 z-50 w-full border-b bg-background shadow-md">
          <NavLinks onClick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

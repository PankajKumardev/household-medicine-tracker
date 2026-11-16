"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LayoutDashboard, Menu, Pill } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "Cabinet", icon: LayoutDashboard },
  { href: "/medicines", label: "Medicines", icon: Pill },
  { href: "/reports", label: "Reports", icon: ClipboardList },
];

function screenName(pathname: string) {
  if (pathname.startsWith("/medicines")) return "Medicines";
  if (pathname.startsWith("/reports")) return "Reports";
  return "Cabinet";
}

function BrandMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="9" y="2" width="14" height="28" rx="7" fill="currentColor" />
      <rect x="9" y="15" width="14" height="2" fill="#ffffff" />
    </svg>
  );
}

function NavLinks({ pathname }: { pathname: string }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {links.map((link) => {
        const Icon = link.icon;
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: active ? "secondary" : "ghost" }),
              "h-9 w-full justify-start px-2.5"
            )}
          >
            <Icon strokeWidth={1.5} />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <BrandMark className="mark" />
          <div>
            <strong>Cabinet</strong>
            <span>Medicine tracker</span>
          </div>
        </div>
        <NavLinks pathname={pathname} />
        <div className="bottom">
          <p>DBMS Lab, MCA</p>
          <p>JIIT Noida</p>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <Sheet>
            <SheetTrigger
              render={
                <Button variant="ghost" size="icon" aria-label="Open menu" />
              }
            >
              <Menu strokeWidth={1.5} />
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <BrandMark className="size-6 text-primary" />
                  Cabinet
                </SheetTitle>
              </SheetHeader>
              <NavLinks pathname={pathname} />
            </SheetContent>
          </Sheet>
          <strong>{screenName(pathname)}</strong>
        </header>
        <main id="content" className="canvas">
          {children}
        </main>
      </div>
    </div>
  );
}

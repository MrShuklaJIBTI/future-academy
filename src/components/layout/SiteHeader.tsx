"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AcademyLogo } from "@/components/brand/AcademyLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

interface SiteHeaderProps {
  academyName: string;
  logoUrl?: string | null;
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#courses", label: "Courses" },
  { href: "/study-materials", label: "Study Material" },
  { href: "/tests", label: "Online Tests" },
  { href: "/announcements", label: "Notices" },
  { href: "/#about", label: "About" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader({ academyName, logoUrl }: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0B1622]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <AcademyLogo academyName={academyName} logoUrl={logoUrl} />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : !item.href.startsWith("/#") && pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-teal-50 text-[#084C5C] dark:bg-teal-950/60 dark:text-teal-300"
                    : "text-slate-700 hover:bg-slate-100 hover:text-[#084C5C] dark:text-slate-200 dark:hover:bg-[#132232] dark:hover:text-teal-300"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="ml-1.5">
            <ThemeToggle />
          </div>
          <Link
            href="/#enquiry"
            className="ml-2 inline-flex items-center justify-center rounded-md bg-[#9E142C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C]"
          >
            Admission Enquiry
          </Link>
        </nav>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#132232]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-[#0B1622] lg:hidden"
        >
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2.5 text-base font-medium text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#132232]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/#enquiry"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded-md bg-[#9E142C] px-4 py-2.5 text-base font-semibold text-white hover:bg-[#7F0F23]"
            >
              Admission Enquiry
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

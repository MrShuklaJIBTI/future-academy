"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  ClipboardCheck,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import type { AdminUser } from "@/types/database";

interface AdminShellProps {
  admin: AdminUser;
  children: React.ReactNode;
}

const BASE_ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/enquiries", label: "Admission Enquiries", icon: Users },
  { href: "/admin/study-materials", label: "Study Material", icon: BookOpen },
  { href: "/admin/tests", label: "Online Tests", icon: ClipboardCheck },
  { href: "/admin/announcements", label: "Notifications", icon: Bell },
  { href: "/admin/settings", label: "Website Settings", icon: Settings },
];

export function AdminShell({ admin, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navItems =
    admin.role === "super_admin"
      ? [
          ...BASE_ADMIN_NAV,
          { href: "/admin/admins", label: "Admin Accounts", icon: ShieldCheck },
        ]
      : BASE_ADMIN_NAV;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#09111A] dark:text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <header className="flex items-center justify-between border-b border-white/10 bg-[#063B48] px-4 py-3 text-white dark:bg-[#060E16] lg:hidden">
        <div className="flex items-center gap-2">
          <span className="font-bold tracking-tight">FUTURE ACADEMY</span>
          <span className="rounded bg-[#9E142C] px-2 py-0.5 text-[10px] font-bold uppercase">
            Admin
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle variant="dark-surface" />
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle admin menu"
            className="rounded p-1.5 hover:bg-white/10"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? "block" : "hidden"
        } lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-slate-200 bg-[#063B48] text-slate-100 dark:border-slate-800 dark:bg-[#060E16]`}
      >
        <div className="hidden lg:flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="text-sm font-bold tracking-wide text-white">FUTURE ACADEMY</p>
            <p className="text-[11px] font-medium text-teal-200">Admin Control Panel</p>
          </div>
          <ThemeToggle variant="dark-surface" />
        </div>

        <nav aria-label="Admin sidebar" className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#0A687C] text-white"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{admin.full_name}</p>
            <p className="text-slate-300 truncate">{admin.email}</p>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/25 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:bg-white/10"
            >
              View Public Site
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#9E142C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#7F0F23] disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              {loggingOut ? "Signing Out..." : "Sign Out"}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}

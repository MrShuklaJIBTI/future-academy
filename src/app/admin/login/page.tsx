"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { AcademyLogo } from "@/components/brand/AcademyLogo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload?.error?.message || "Invalid administrator credentials."
        );
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#09111A] flex flex-col justify-center px-4 py-12">
      <div className="fixed top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/">
            <AcademyLogo academyName="FUTURE ACADEMY" size="lg" />
          </Link>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-[#111D2B]">
          <div className="flex items-center gap-2 text-[#084C5C] dark:text-teal-300">
            <ShieldCheck className="h-5 w-5" />
            <h1 className="text-xl font-bold">Administrator Sign In</h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Restricted to authorised academy administrators. Accounts are provisioned
            through the secure server CLI or Super Admin panel.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
            >
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter administrator password"
                className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#084C5C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0A687C] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              {loading ? "Signing In..." : "Sign In to Admin Dashboard"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-4 text-center dark:border-slate-800">
            <Link
              href="/"
              className="text-xs font-semibold text-[#084C5C] hover:underline dark:text-teal-300"
            >
              ← Return to Public Website
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

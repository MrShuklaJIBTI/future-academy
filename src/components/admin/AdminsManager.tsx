"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Loader2, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import type { AdminRole, AdminUser } from "@/types/database";

interface AdminsManagerProps {
  currentAdminId: string;
  initialAdmins: AdminUser[];
}

const INPUT_CLASS =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100";

export function AdminsManager({
  currentAdminId,
  initialAdmins,
}: AdminsManagerProps) {
  const [admins, setAdmins] = useState<AdminUser[]>(initialAdmins);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<AdminRole>("admin");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function handleCreateAdmin(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(
          payload?.error?.message || "Unable to add administrator account."
        );
        return;
      }

      const created = payload.data.admin as AdminUser;
      setAdmins((prev) => [...prev, created]);
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("admin");
      setStatusMessage(
        `Administrator account created for ${created.email}. They can now sign in at /admin/login.`
      );
    } catch {
      setErrorMessage("Network error while creating administrator account.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(target: AdminUser) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/admin/admins/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !target.is_active }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to update status.");
        return;
      }
      const updated = payload.data.admin as AdminUser;
      setAdmins((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch {
      setErrorMessage("Network error while updating administrator status.");
    }
  }

  async function handleDelete(target: AdminUser) {
    if (
      !window.confirm(
        `Remove administrator access for ${target.full_name} (${target.email})?`
      )
    ) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/admin/admins/${target.id}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to remove administrator.");
        return;
      }
      setAdmins((prev) => prev.filter((a) => a.id !== target.id));
      setStatusMessage(`Removed administrator account (${target.email}).`);
    } catch {
      setErrorMessage("Network error while removing administrator.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 self-start dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="flex items-center gap-2 text-[#084C5C] dark:text-teal-300">
          <UserPlus className="h-5 w-5" />
          <h2 className="text-base font-bold">Add Administrator Account</h2>
        </div>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          Add another authorised administrator (such as an institute co-owner or
          director). Public admin signup remains disabled.
        </p>

        {statusMessage && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleCreateAdmin} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="new-admin-name"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Full Name
            </label>
            <input
              id="new-admin-name"
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Institute Director"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="new-admin-email"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Email Address
            </label>
            <input
              id="new-admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="new-admin-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="new-admin-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, upper + lower + number"
                className="w-full rounded-md border border-slate-300 bg-white pl-3 pr-10 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-admin-role"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Role
            </label>
            <select
              id="new-admin-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className={INPUT_CLASS}
            >
              <option value="admin">Admin (Manage Content, Enquiries &amp; Tests)</option>
              <option value="super_admin">
                Super Admin (Full Access + Manage Admins)
              </option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#084C5C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A687C] disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            Create Administrator Account
          </button>
        </form>
      </section>

      <section className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 flex items-center gap-2 dark:border-slate-800 dark:bg-[#0D1824]">
          <ShieldCheck className="h-4 w-4 text-[#084C5C] dark:text-teal-300" />
          <h2 className="text-sm font-bold text-[#084C5C] dark:text-teal-300">
            Registered Administrators ({admins.length})
          </h2>
        </div>

        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {admins.map((item) => {
            const isSelf = item.id === currentAdminId;
            return (
              <li
                key={item.id}
                className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#084C5C] dark:text-teal-300 truncate">
                      {item.full_name}
                    </p>
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-semibold uppercase text-[#084C5C] dark:bg-teal-950/60 dark:text-teal-300">
                      {item.role}
                    </span>
                    {isSelf && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        You
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {item.email}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={() => void handleToggleActive(item)}
                    className={`rounded px-2.5 py-1 text-xs font-semibold ${
                      item.is_active
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    } ${isSelf ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    {item.is_active ? "Active" : "Inactive"}
                  </button>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      aria-label={`Remove ${item.email}`}
                      className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-[#9E142C] hover:bg-red-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

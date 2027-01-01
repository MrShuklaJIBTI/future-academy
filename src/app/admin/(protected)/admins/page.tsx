import React from "react";
import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/admin";
import { createAdminSupabaseClient } from "@/lib/supabase/server";
import { AdminsManager } from "@/components/admin/AdminsManager";
import type { AdminUser } from "@/types/database";

export default async function AdminAccountsPage() {
  const { admin } = await requireAdminPage();
  if (admin.role !== "super_admin") {
    redirect("/admin");
  }

  const adminClient = createAdminSupabaseClient();
  const { data } = await adminClient
    .from("admin_users")
    .select("id, email, full_name, role, is_active, created_at, updated_at")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          Administrator Accounts
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Securely add or manage co-administrators for FUTURE ACADEMY without exposing a
          public registration page.
        </p>
      </div>
      <AdminsManager
        currentAdminId={admin.id}
        initialAdmins={(data ?? []) as AdminUser[]}
      />
    </div>
  );
}

import React, { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { AdminShell } from "@/components/admin/AdminShell";

async function ProtectedAdminGate({ children }: { children: React.ReactNode }) {
  const { admin } = await requireAdminPage();
  return <AdminShell admin={admin}>{children}</AdminShell>;
}

export default function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-[#09111A] flex items-center justify-center p-6">
          <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Verifying administrator session...
          </div>
        </div>
      }
    >
      <ProtectedAdminGate>{children}</ProtectedAdminGate>
    </Suspense>
  );
}

import React from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { EnquiriesManager } from "@/components/admin/EnquiriesManager";
import type { AdmissionEnquiry } from "@/types/database";

export default async function AdminEnquiriesPage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase
    .from("admission_enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          Admission Enquiries
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Review parent/student enquiries, update follow-up status, and remove obsolete
          entries.
        </p>
      </div>
      <EnquiriesManager initialEnquiries={(data ?? []) as AdmissionEnquiry[]} />
    </div>
  );
}

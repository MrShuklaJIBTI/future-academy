import React from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { DEFAULT_PUBLIC_SETTINGS } from "@/lib/data/public";
import { SettingsManager } from "@/components/admin/SettingsManager";
import type { WebsiteSettings } from "@/types/database";

export default async function AdminSettingsPage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase
    .from("website_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle<WebsiteSettings>();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          Website Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Configure academy branding, contact details, WhatsApp integration number, map
          location, and About Us content.
        </p>
      </div>
      <SettingsManager initialSettings={data ?? DEFAULT_PUBLIC_SETTINGS} />
    </div>
  );
}

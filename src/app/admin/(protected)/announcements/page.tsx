import React from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { AnnouncementsManager } from "@/components/admin/AnnouncementsManager";
import type { Announcement } from "@/types/database";

export default async function AdminAnnouncementsPage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase
    .from("announcements")
    .select("*")
    .order("published_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          Holiday Notices &amp; Announcements
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Create, schedule, activate, or retire holiday notices and institute updates.
        </p>
      </div>
      <AnnouncementsManager initialAnnouncements={(data ?? []) as Announcement[]} />
    </div>
  );
}

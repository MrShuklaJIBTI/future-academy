import React from "react";
import { requireAdminPage } from "@/lib/auth/admin";
import { StudyMaterialsManager } from "@/components/admin/StudyMaterialsManager";
import type { AcademyClass, Chapter, StudyResource, Subject } from "@/types/database";

export default async function AdminStudyMaterialsPage() {
  const { supabase } = await requireAdminPage();

  const [classesRes, subjectsRes, chaptersRes, resourcesRes] = await Promise.all([
    supabase.from("classes").select("*").order("display_order", { ascending: true }),
    supabase.from("subjects").select("*").order("display_order", { ascending: true }),
    supabase.from("chapters").select("*").order("chapter_number", { ascending: true }),
    supabase.from("study_resources").select("*").order("display_order", { ascending: true }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
          Study Material Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Organise chapters and upload, replace, publish, or remove original PDF notes
          and NCERT reference links.
        </p>
      </div>
      <StudyMaterialsManager
        classes={(classesRes.data ?? []) as AcademyClass[]}
        subjects={(subjectsRes.data ?? []) as Subject[]}
        initialChapters={(chaptersRes.data ?? []) as Chapter[]}
        initialResources={(resourcesRes.data ?? []) as StudyResource[]}
      />
    </div>
  );
}

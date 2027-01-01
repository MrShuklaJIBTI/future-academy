"use client";

import React, { useState } from "react";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import type { Announcement, AnnouncementCategory } from "@/types/database";

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

const INPUT_CLASS =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100";

export function AnnouncementsManager({
  initialAnnouncements,
}: {
  initialAnnouncements: Announcement[];
}) {
  const [items, setItems] = useState<Announcement[]>(initialAnnouncements);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<AnnouncementCategory>("holiday");
  const [isActive, setIsActive] = useState(true);
  const [publishedAt, setPublishedAt] = useState(() =>
    toLocalDateTimeInput(new Date().toISOString())
  );
  const [expiresAt, setExpiresAt] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setContent("");
    setCategory("holiday");
    setIsActive(true);
    setPublishedAt(toLocalDateTimeInput(new Date().toISOString()));
    setExpiresAt("");
  }

  function startEdit(item: Announcement) {
    setEditingId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setCategory(item.category);
    setIsActive(item.is_active);
    setPublishedAt(toLocalDateTimeInput(item.published_at));
    setExpiresAt(toLocalDateTimeInput(item.expires_at));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMessage(null);

    try {
      const payloadBody = {
        title,
        content,
        category,
        isActive,
        publishedAt: publishedAt ? new Date(publishedAt).toISOString() : undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      };

      const url = editingId
        ? `/api/admin/announcements/${editingId}`
        : "/api/admin/announcements";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to save announcement.");
        return;
      }

      const saved = payload.data.announcement as Announcement;
      if (editingId) {
        setItems((prev) => prev.map((it) => (it.id === saved.id ? saved : it)));
      } else {
        setItems((prev) => [saved, ...prev]);
      }
      resetForm();
    } catch {
      setErrorMessage("Network error while saving announcement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(item: Announcement) {
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/announcements/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: item.title,
          content: item.content,
          category: item.category,
          isActive: !item.is_active,
          publishedAt: item.published_at,
          expiresAt: item.expires_at,
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to toggle status.");
        return;
      }
      const saved = payload.data.announcement as Announcement;
      setItems((prev) => prev.map((it) => (it.id === saved.id ? saved : it)));
    } catch {
      setErrorMessage("Network error while updating announcement.");
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this announcement permanently?")) return;
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, { method: "DELETE" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to delete announcement.");
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== id));
      if (editingId === id) resetForm();
    } catch {
      setErrorMessage("Network error while deleting announcement.");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 self-start dark:border-slate-800 dark:bg-[#111D2B]">
        <h2 className="text-lg font-bold text-[#084C5C] dark:text-teal-300">
          {editingId ? "Edit Notice" : "Publish New Notice"}
        </h2>

        {errorMessage && (
          <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notice Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Republic Day Holiday Notice"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                className={INPUT_CLASS}
              >
                <option value="holiday">Holiday</option>
                <option value="general">General</option>
                <option value="exam">Exam</option>
                <option value="admission">Admission</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#084C5C]"
                />
                Active on Website
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Message Content
            </label>
            <textarea
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Enter notice details..."
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Publish Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={publishedAt}
                onChange={(e) => setPublishedAt(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Expiry Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-[#084C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A687C] disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {editingId ? "Update Notice" : "Create Notice"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#162739] cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111D2B] dark:text-slate-400">
            No announcements published yet.
          </div>
        ) : (
          items.map((item) => (
            <article
              key={item.id}
              className="rounded-lg border border-slate-200 bg-white p-5 space-y-2 dark:border-slate-800 dark:bg-[#111D2B]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-semibold uppercase text-[#084C5C] dark:bg-teal-950/60 dark:text-teal-300">
                    {item.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleActive(item)}
                    className={`rounded px-2 py-0.5 text-xs font-semibold cursor-pointer ${
                      item.is_active
                        ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {item.is_active ? "Active" : "Inactive"}
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="inline-flex items-center gap-1 font-semibold text-[#084C5C] hover:underline dark:text-teal-300 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="inline-flex items-center gap-1 font-semibold text-[#9E142C] hover:underline dark:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <h3 className="text-base font-bold text-[#084C5C] dark:text-teal-300">
                {item.title}
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">
                {item.content}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Publish: {new Date(item.published_at).toLocaleString("en-IN")}
                {item.expires_at
                  ? ` · Expires: ${new Date(item.expires_at).toLocaleString("en-IN")}`
                  : ""}
              </p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

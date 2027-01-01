"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Loader2, Search, Trash2 } from "lucide-react";
import type { AdmissionEnquiry, EnquiryStatus } from "@/types/database";

const STATUS_OPTIONS: EnquiryStatus[] = ["new", "contacted", "enrolled", "closed"];

const FIELD_CLASS =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100";

export function EnquiriesManager({
  initialEnquiries,
}: {
  initialEnquiries: AdmissionEnquiry[];
}) {
  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>(initialEnquiries);
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedEnquiry, setSelectedEnquiry] = useState<AdmissionEnquiry | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>("new");
  const [editNotes, setEditNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams();
      if (classFilter) params.set("class", classFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());

      const res = await fetch(`/api/admin/enquiries?${params.toString()}`);
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Failed to load enquiries.");
        return;
      }
      setEnquiries(payload.data.enquiries);
    } catch {
      setErrorMessage("Network error while fetching enquiries.");
    } finally {
      setLoading(false);
    }
  }, [classFilter, searchQuery, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchEnquiries();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [fetchEnquiries]);

  function openDetail(item: AdmissionEnquiry) {
    setSelectedEnquiry(item);
    setEditStatus(item.status);
    setEditNotes(item.admin_notes || "");
  }

  async function handleSaveUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEnquiry) return;
    setSaving(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`/api/admin/enquiries/${selectedEnquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: editStatus, adminNotes: editNotes }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Failed to update enquiry.");
        return;
      }
      const updated = payload.data.enquiry as AdmissionEnquiry;
      setEnquiries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      setSelectedEnquiry(updated);
    } catch {
      setErrorMessage("Network error while updating enquiry.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this admission enquiry permanently?")) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/enquiries/${id}`, { method: "DELETE" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Failed to delete enquiry.");
        return;
      }
      setEnquiries((prev) => prev.filter((item) => item.id !== id));
      if (selectedEnquiry?.id === id) {
        setSelectedEnquiry(null);
      }
    } catch {
      setErrorMessage("Network error while deleting enquiry.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-4 grid gap-3 sm:grid-cols-3 dark:border-slate-800 dark:bg-[#111D2B]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student, parent, mobile..."
            className="w-full rounded-md border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100"
          />
        </div>

        <select
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">All Classes</option>
          <option value="Class 9">Class 9</option>
          <option value="Class 10">Class 10</option>
          <option value="Class 11">Class 11</option>
          <option value="Class 12">Class 12</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={FIELD_CLASS}
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st} className="capitalize">
              {st}
            </option>
          ))}
        </select>
      </div>

      {errorMessage && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200">
          {errorMessage}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-x-auto dark:border-slate-800 dark:bg-[#111D2B]">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 dark:bg-[#0D1824] dark:border-slate-800 dark:text-slate-300">
              <tr>
                <th className="px-4 py-3">Student &amp; Parent</th>
                <th className="px-4 py-3">Class / Subject</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading && enquiries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">
                    Loading enquiries...
                  </td>
                </tr>
              ) : enquiries.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500 dark:text-slate-400">
                    No enquiries match the selected filters.
                  </td>
                </tr>
              ) : (
                enquiries.map((item) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50 dark:hover:bg-[#162739] ${
                      selectedEnquiry?.id === item.id
                        ? "bg-teal-50/50 dark:bg-teal-950/30"
                        : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#084C5C] dark:text-teal-300">
                        {item.student_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Parent: {item.parent_name} · {item.contact_number}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {item.current_class}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {item.interested_subject}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-semibold capitalize text-[#084C5C] dark:bg-teal-950/60 dark:text-teal-300">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        className="text-xs font-semibold text-[#084C5C] hover:underline dark:text-teal-300 cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        aria-label={`Delete enquiry for ${item.student_name}`}
                        className="inline-flex items-center text-xs text-[#9E142C] hover:underline dark:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 self-start dark:border-slate-800 dark:bg-[#111D2B]">
          {!selectedEnquiry ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select an enquiry from the table to view details, update status, or add
              follow-up notes.
            </p>
          ) : (
            <form onSubmit={handleSaveUpdate} className="space-y-4">
              <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                <h2 className="text-lg font-bold text-[#084C5C] dark:text-teal-300">
                  {selectedEnquiry.student_name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Submitted on{" "}
                  {new Date(selectedEnquiry.created_at).toLocaleString("en-IN")}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Parent / Guardian</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedEnquiry.parent_name}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Contact Number</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedEnquiry.contact_number}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Class</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedEnquiry.current_class}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Subject</dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {selectedEnquiry.interested_subject}
                  </dd>
                </div>
                {selectedEnquiry.school_name && (
                  <div className="col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400">School</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {selectedEnquiry.school_name}
                    </dd>
                  </div>
                )}
                {selectedEnquiry.message && (
                  <div className="col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400">Message</dt>
                    <dd className="mt-1 rounded bg-slate-50 p-2.5 text-slate-800 whitespace-pre-line dark:bg-[#0D1824] dark:text-slate-200">
                      {selectedEnquiry.message}
                    </dd>
                  </div>
                )}
              </dl>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Enquiry Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                  className={FIELD_CLASS}
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st} className="capitalize">
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Administrator Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Call notes, batch discussion, follow-up date..."
                  className={FIELD_CLASS}
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#084C5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A687C] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Status &amp; Notes
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

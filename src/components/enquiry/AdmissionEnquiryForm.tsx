"use client";

import React, { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, MessageSquare } from "lucide-react";

type ClassChoice = "Class 9" | "Class 10" | "Class 11" | "Class 12";
type SubjectChoice = "Mathematics" | "Science" | "Mathematics & Science";

interface EnquirySubmissionResult {
  enquiryId: string;
  whatsappUrl: string | null;
  whatsappConfigured: boolean;
  note: string;
}

const INPUT_CLASS =
  "mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#084C5C] focus:outline-none dark:border-slate-700 dark:bg-[#0D1824] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400";

export function AdmissionEnquiryForm() {
  const [studentName, setStudentName] = useState("");
  const [parentName, setParentName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [currentClass, setCurrentClass] = useState<ClassChoice>("Class 9");
  const [interestedSubject, setInterestedSubject] =
    useState<SubjectChoice>("Mathematics");
  const [schoolName, setSchoolName] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<EnquirySubmissionResult | null>(null);

  const isSeniorClass = currentClass === "Class 11" || currentClass === "Class 12";

  function handleClassChange(nextClass: ClassChoice) {
    setCurrentClass(nextClass);
    if (nextClass === "Class 11" || nextClass === "Class 12") {
      setInterestedSubject("Mathematics");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName,
          parentName,
          contactNumber,
          currentClass,
          interestedSubject,
          schoolName,
          message,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload?.error?.message || "Unable to submit admission enquiry."
        );
        if (payload?.error?.details) {
          setFieldErrors(payload.error.details);
        }
        return;
      }

      setResult(payload.data);
      setStudentName("");
      setParentName("");
      setContactNumber("");
      setSchoolName("");
      setMessage("");
    } catch {
      setErrorMessage(
        "Network error while submitting enquiry. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 shadow-xs dark:border-slate-800 dark:bg-[#111D2B]">
      <div className="border-b border-slate-200 pb-4 mb-6 dark:border-slate-800">
        <h3 className="text-xl font-bold text-[#084C5C] dark:text-teal-300">
          Admission Enquiry Form
        </h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Submit student details below. Our team will review your enquiry, and you can
          also prepare a direct WhatsApp message after submission.
        </p>
      </div>

      {result && (
        <div
          role="status"
          className="mb-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold">
                Admission enquiry recorded successfully.
              </p>
              <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
                {result.note}
              </p>

              {result.whatsappUrl && (
                <div className="mt-3">
                  <a
                    href={result.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md bg-[#084C5C] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A687C]"
                  >
                    <MessageSquare className="h-4 w-4" />
                    Send Pre-filled Enquiry on WhatsApp
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/50 dark:text-red-200"
        >
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="enquiry-student-name"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Student Name <span className="text-[#9E142C] dark:text-rose-400">*</span>
            </label>
            <input
              id="enquiry-student-name"
              type="text"
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter student full name"
              className={INPUT_CLASS}
            />
            {fieldErrors.studentName && (
              <p className="mt-1 text-xs text-[#9E142C] dark:text-rose-400">
                {fieldErrors.studentName[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="enquiry-parent-name"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Parent / Guardian Name{" "}
              <span className="text-[#9E142C] dark:text-rose-400">*</span>
            </label>
            <input
              id="enquiry-parent-name"
              type="text"
              required
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              placeholder="Enter parent or guardian name"
              className={INPUT_CLASS}
            />
            {fieldErrors.parentName && (
              <p className="mt-1 text-xs text-[#9E142C] dark:text-rose-400">
                {fieldErrors.parentName[0]}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="enquiry-contact"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Contact Number (India){" "}
              <span className="text-[#9E142C] dark:text-rose-400">*</span>
            </label>
            <input
              id="enquiry-contact"
              type="tel"
              inputMode="numeric"
              required
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              placeholder="10-digit mobile number"
              className={INPUT_CLASS}
            />
            {fieldErrors.contactNumber && (
              <p className="mt-1 text-xs text-[#9E142C] dark:text-rose-400">
                {fieldErrors.contactNumber[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="enquiry-class"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Current Class <span className="text-[#9E142C] dark:text-rose-400">*</span>
            </label>
            <select
              id="enquiry-class"
              value={currentClass}
              onChange={(e) => handleClassChange(e.target.value as ClassChoice)}
              className={INPUT_CLASS}
            >
              <option value="Class 9">Class 9</option>
              <option value="Class 10">Class 10</option>
              <option value="Class 11">Class 11</option>
              <option value="Class 12">Class 12</option>
            </select>
            {fieldErrors.currentClass && (
              <p className="mt-1 text-xs text-[#9E142C] dark:text-rose-400">
                {fieldErrors.currentClass[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="enquiry-subject"
              className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Interested Subject{" "}
              <span className="text-[#9E142C] dark:text-rose-400">*</span>
            </label>
            <select
              id="enquiry-subject"
              value={interestedSubject}
              onChange={(e) => setInterestedSubject(e.target.value as SubjectChoice)}
              className={INPUT_CLASS}
            >
              <option value="Mathematics">Mathematics</option>
              {!isSeniorClass && <option value="Science">Science</option>}
              {!isSeniorClass && (
                <option value="Mathematics & Science">
                  Mathematics &amp; Science
                </option>
              )}
            </select>
            {fieldErrors.interestedSubject && (
              <p className="mt-1 text-xs text-[#9E142C] dark:text-rose-400">
                {fieldErrors.interestedSubject[0]}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="enquiry-school"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            School Name{" "}
            <span className="text-slate-500 dark:text-slate-400 font-normal">
              (Optional)
            </span>
          </label>
          <input
            id="enquiry-school"
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="Current school name"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-message"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
          >
            Additional Message{" "}
            <span className="text-slate-500 dark:text-slate-400 font-normal">
              (Optional)
            </span>
          </label>
          <textarea
            id="enquiry-message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Preferred batch timing or questions regarding syllabus"
            className={INPUT_CLASS}
          />
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Valid 10-digit Indian mobile numbers starting with 6–9 are accepted.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#9E142C] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C] disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Submitting Enquiry..." : "Submit Admission Enquiry"}
          </button>
        </div>
      </form>
    </div>
  );
}

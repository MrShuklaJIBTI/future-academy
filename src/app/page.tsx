import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckCircle,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from "lucide-react";
import {
  getActiveAnnouncements,
  getPublicCurriculum,
  getPublishedStudyCatalog,
  getPublishedTestsCatalog,
  getWebsiteSettings,
} from "@/lib/data/public";
import { sanitizeMapsEmbedUrl } from "@/lib/security/http";
import { normalizeWhatsAppDigits } from "@/lib/utils/whatsapp";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AdmissionEnquiryForm } from "@/components/enquiry/AdmissionEnquiryForm";
import { NcertBooksModalButton } from "@/components/study/NcertBooksModalButton";

const COURSE_COVERAGE = [
  {
    grade: "Class 9",
    subjects: "Mathematics, Science",
    focus: "Conceptual foundation aligned with NCERT Class 9 curriculum.",
  },
  {
    grade: "Class 10",
    subjects: "Mathematics, Science",
    focus: "Board exam readiness with structured chapter notes and objective tests.",
  },
  {
    grade: "Class 11",
    subjects: "Mathematics",
    focus: "Senior secondary Mathematics problem-solving and formula mastery.",
  },
  {
    grade: "Class 12",
    subjects: "Mathematics",
    focus: "Comprehensive Board Mathematics preparation and timed chapter tests.",
  },
];

async function HomePortalContent() {
  await connection();
  const [{ settings }, announcements, curriculum, studyCatalog, testsCatalog] =
    await Promise.all([
      getWebsiteSettings(),
      getActiveAnnouncements(4),
      getPublicCurriculum(),
      getPublishedStudyCatalog(),
      getPublishedTestsCatalog(),
    ]);

  const safeEmbedUrl = sanitizeMapsEmbedUrl(settings.google_maps_embed_url);
  const whatsappDigits = normalizeWhatsAppDigits(settings.whatsapp_number);
  const coursesToShow =
    curriculum.courses.length > 0
      ? curriculum.courses.map((c) => ({
          grade: c.classItem.name,
          subjects: c.subjects.map((s) => s.name).join(", "),
          focus: c.classItem.description,
        }))
      : COURSE_COVERAGE;

  return (
    <>
      <SiteHeader academyName={settings.academy_name} logoUrl={settings.logo_url} />

      <main id="main-content" className="flex-1">
        {/* Active Notice Banner */}
        {announcements.length > 0 && (
          <div className="border-b border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/50">
            <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
                <Bell className="h-4 w-4 shrink-0 text-[#9E142C] dark:text-rose-400" />
                <span className="font-semibold uppercase text-xs tracking-wide text-[#9E142C] dark:text-rose-300">
                  {announcements[0].category === "holiday" ? "Holiday Notice" : "Notice"}:
                </span>
                <span className="font-medium truncate">{announcements[0].title}</span>
              </div>
              <Link
                href="/announcements"
                className="text-xs font-semibold text-[#084C5C] underline hover:text-[#063B48] dark:text-teal-300 dark:hover:text-teal-200 shrink-0"
              >
                View all notices ({announcements.length})
              </Link>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#09111A]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="inline-flex items-center gap-2 rounded border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#084C5C] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                  Learn · Grow · Excel — Classes 9 to 12
                </p>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                  <span className="text-[#8E1126] dark:text-rose-400">
                    {settings.academy_name.split(" ")[0] || "FUTURE"}
                  </span>{" "}
                  <span className="text-[#084C5C] dark:text-teal-300">
                    {settings.academy_name.split(" ").slice(1).join(" ") || "ACADEMY"}
                  </span>
                </h1>
                <p className="mt-4 text-base leading-relaxed text-slate-700 dark:text-slate-300 sm:text-lg max-w-2xl">
                  {settings.tagline ||
                    "Structured academic coaching and digital learning resources in Mathematics and Science for Classes 9 to 12, aligned with NCERT concepts."}
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/#enquiry"
                    className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C]"
                  >
                    Admission Enquiry
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/study-materials"
                    className="inline-flex items-center gap-2 rounded-md bg-[#084C5C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0A687C]"
                  >
                    <BookOpen className="h-4 w-4" />
                    Study Material Portal
                  </Link>
                  <Link
                    href="/tests"
                    className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-[#084C5C] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111D2B] dark:text-teal-300 dark:hover:bg-[#1A2B3E]"
                  >
                    <ClipboardCheck className="h-4 w-4 text-[#084C5C] dark:text-teal-300" />
                    Online MCQ Tests
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 sm:p-6 dark:border-slate-800 dark:bg-[#111D2B]">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-[#084C5C] dark:text-teal-300">
                    Academic Coverage Matrix
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    Dedicated batches and chapter-wise resources offered exclusively for:
                  </p>
                  <div className="mt-4 overflow-hidden rounded-md border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#0D1824]">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#084C5C] text-white text-xs uppercase">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Class</th>
                          <th className="px-4 py-2.5 font-semibold">Subjects Offered</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        <tr>
                          <td className="px-4 py-2.5 font-semibold text-[#084C5C] dark:text-teal-300">
                            Class 9
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                            Mathematics, Science
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-semibold text-[#084C5C] dark:text-teal-300">
                            Class 10
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                            Mathematics, Science
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-semibold text-[#084C5C] dark:text-teal-300">
                            Class 11
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                            Mathematics
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-semibold text-[#084C5C] dark:text-teal-300">
                            Class 12
                          </td>
                          <td className="px-4 py-2.5 text-slate-700 dark:text-slate-200">
                            Mathematics
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Courses Overview */}
        <section
          id="courses"
          className="border-b border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-[#0D1824]"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300 sm:text-3xl">
                Courses &amp; Class-wise Offerings
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
                Curriculum structured around NCERT concepts, regular problem practice, and
                chapter-level online evaluation.
              </p>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {coursesToShow.map((course) => (
                <article
                  key={course.grade}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111D2B]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold text-[#084C5C] dark:text-teal-300">
                        {course.grade}
                      </span>
                      <span className="rounded bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#084C5C] dark:bg-teal-950/60 dark:text-teal-300">
                        NCERT Aligned
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[#9E142C] dark:text-rose-400">
                      {course.subjects}
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {course.focus}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
                    <Link
                      href="/study-materials"
                      className="text-[#084C5C] hover:underline dark:text-teal-300"
                    >
                      Study Notes
                    </Link>
                    <Link
                      href="/tests"
                      className="text-[#9E142C] hover:underline dark:text-rose-400"
                    >
                      Chapter Tests
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Study Material & Online Test Overview */}
        <section className="border-b border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-[#09111A]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between dark:border-slate-800 dark:bg-[#111D2B]">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-teal-50 text-[#084C5C] dark:bg-teal-950/70 dark:text-teal-300">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-[#084C5C] dark:text-teal-300">
                    Study Material Portal
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Access published chapter notes, important formula sheets, solved
                    examples, and practice question PDFs organised by Class, Subject, and
                    Chapter, alongside official NCERT textbook links.
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-[#084C5C] dark:text-teal-400" />
                      <span>
                        Published Chapters: {studyCatalog.chapters.length} · Published
                        Resources: {studyCatalog.resources.length}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-[#084C5C] dark:text-teal-400" />
                      <span>Direct PDF viewing and download on mobile and desktop</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/study-materials"
                    className="inline-flex items-center gap-2 rounded-md bg-[#084C5C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A687C]"
                  >
                    Browse Study Materials
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <NcertBooksModalButton label="NCERT Books (Chapter PDF)" variant="outline" />
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between dark:border-slate-800 dark:bg-[#111D2B]">
                <div>
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-rose-50 text-[#9E142C] dark:bg-rose-950/70 dark:text-rose-400">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-xl font-bold text-[#084C5C] dark:text-teal-300">
                    Online MCQ Examination Portal
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    Attempt timed chapter-wise objective assessments directly in your
                    browser with server-verified scoring, automatic submission on timer
                    expiry, and post-submission answer explanations.
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-200">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-[#9E142C] dark:text-rose-400" />
                      <span>Published Tests Available: {testsCatalog.tests.length}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-[#9E142C] dark:text-rose-400" />
                      <span>Instant score breakdown, accuracy, and time analysis</span>
                    </li>
                  </ul>
                </div>
                <div className="mt-6">
                  <Link
                    href="/tests"
                    className="inline-flex items-center gap-2 rounded-md bg-[#9E142C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7F0F23] dark:bg-[#B91C32] dark:hover:bg-[#9E142C]"
                  >
                    Go to Online Tests
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* About Us */}
        <section
          id="about"
          className="border-b border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-[#0D1824]"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#111D2B]">
              <h2 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300">
                {settings.about_title || `About ${settings.academy_name}`}
              </h2>
              {settings.about_content ? (
                <div className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
                  {settings.about_content}
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                  {settings.academy_name} provides structured Mathematics and Science
                  coaching for Classes 9 to 12. The administrator can publish the full
                  institute introduction from the Website Settings section of the Admin
                  Dashboard.
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Admission Enquiry */}
        <section
          id="enquiry"
          className="border-b border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-[#09111A]"
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300 sm:text-3xl">
                Admissions &amp; Batch Enquiry
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 sm:text-base">
                Enquire for Class 9, Class 10, Class 11, or Class 12 batches.
              </p>
            </div>
            <AdmissionEnquiryForm />
          </div>
        </section>

        {/* Contact & Location */}
        <section id="contact" className="bg-slate-50 py-14 dark:bg-[#0D1824]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-[#084C5C] dark:text-teal-300 sm:text-3xl">
              Contact &amp; Institute Location
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Reach out using the verified institute contact details configured by the
              administrator.
            </p>

            <div className="mt-8 grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-[#111D2B]">
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[#084C5C] dark:text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Phone Number
                    </p>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {settings.contact_phone || "Configurable via Admin Settings"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageSquare className="h-5 w-5 text-[#084C5C] dark:text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      WhatsApp
                    </p>
                    {whatsappDigits ? (
                      <a
                        href={`https://wa.me/${whatsappDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-semibold text-[#084C5C] underline dark:text-teal-300"
                      >
                        {settings.whatsapp_number}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        Configurable via Admin Settings
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-[#084C5C] dark:text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Email
                    </p>
                    <p className="text-sm text-slate-900 dark:text-slate-100">
                      {settings.contact_email || "Configurable via Admin Settings"}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#9E142C] dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Institute Address
                    </p>
                    <p className="text-sm text-slate-900 dark:text-slate-100">
                      {settings.address || "Address configurable via Admin Settings"}
                    </p>
                    {settings.google_maps_url && (
                      <a
                        href={settings.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#084C5C] underline dark:text-teal-300"
                      >
                        Open in Google Maps
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#084C5C] dark:text-teal-300 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                      Operating Hours
                    </p>
                    <p className="text-sm text-slate-900 dark:text-slate-100">
                      {settings.operating_hours || "Configurable via Admin Settings"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white overflow-hidden min-h-[280px] flex items-center justify-center dark:border-slate-800 dark:bg-[#111D2B]">
                {safeEmbedUrl ? (
                  <iframe
                    src={safeEmbedUrl}
                    title="Institute Location Map"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="h-full min-h-[320px] w-full border-0"
                  />
                ) : (
                  <div className="p-8 text-center">
                    <MapPin className="mx-auto h-8 w-8 text-slate-400" />
                    <p className="mt-2 text-sm font-semibold text-[#084C5C] dark:text-teal-300">
                      Google Maps Location Not Configured Yet
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                      The administrator can add a Google Maps link and embed URL from
                      Admin Dashboard → Website Settings.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter settings={settings} />
    </>
  );
}

function HomeLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#09111A] p-8">
      <div className="mx-auto max-w-7xl animate-pulse space-y-6">
        <div className="h-10 w-56 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-44 rounded-lg bg-slate-100 dark:bg-slate-900" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="h-36 rounded-lg bg-slate-100 dark:bg-slate-900" />
          <div className="h-36 rounded-lg bg-slate-100 dark:bg-slate-900" />
          <div className="h-36 rounded-lg bg-slate-100 dark:bg-slate-900" />
          <div className="h-36 rounded-lg bg-slate-100 dark:bg-slate-900" />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeLoadingSkeleton />}>
      <HomePortalContent />
    </Suspense>
  );
}

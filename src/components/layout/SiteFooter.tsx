import React from "react";
import Link from "next/link";
import { AcademyLogo } from "@/components/brand/AcademyLogo";
import type { WebsiteSettings } from "@/types/database";

interface SiteFooterProps {
  settings: WebsiteSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const socialEntries = Object.entries(settings.social_links || {}).filter(
    ([, url]) => typeof url === "string" && url.trim().length > 0
  );

  return (
    <footer className="mt-auto border-t border-slate-200 bg-[#063B48] text-slate-200 dark:border-slate-800 dark:bg-[#060E16]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="inline-block rounded-lg bg-white px-3 py-2 dark:bg-[#0F1C2A] dark:border dark:border-slate-700">
              <AcademyLogo
                academyName={settings.academy_name}
                logoUrl={settings.logo_url}
                size="sm"
              />
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-200 dark:text-slate-300">
              {settings.tagline ||
                "Focused coaching for Classes 9 to 12 in Mathematics and Science."}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Academic Portal
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/#courses" className="hover:text-white hover:underline">
                  Courses (Classes 9–12)
                </Link>
              </li>
              <li>
                <Link href="/study-materials" className="hover:text-white hover:underline">
                  Study Material Portal
                </Link>
              </li>
              <li>
                <Link href="/tests" className="hover:text-white hover:underline">
                  Online MCQ Tests
                </Link>
              </li>
              <li>
                <Link href="/announcements" className="hover:text-white hover:underline">
                  Notices &amp; Holidays
                </Link>
              </li>
              <li>
                <Link href="/#enquiry" className="hover:text-white hover:underline">
                  Admission Enquiry
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              NCERT Reference
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-200 dark:text-slate-300">
              Curriculum and chapter concepts align with the official NCERT syllabus.
              Original academy notes are distinct from NCERT textbooks.
            </p>
            <a
              href="https://ncert.nic.in/textbook.php"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block text-sm font-medium text-teal-200 underline hover:text-white"
            >
              Official NCERT Textbooks Portal
            </a>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Contact &amp; Administration
            </h3>
            <div className="mt-3 space-y-1.5 text-sm text-slate-200 dark:text-slate-300">
              {settings.contact_phone ? (
                <p>Phone: {settings.contact_phone}</p>
              ) : (
                <p className="text-slate-300/80">Phone: Configurable in Admin Settings</p>
              )}
              {settings.contact_email && <p>Email: {settings.contact_email}</p>}
              {settings.address && <p>{settings.address}</p>}
              {settings.operating_hours && <p>Hours: {settings.operating_hours}</p>}
            </div>

            {socialEntries.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {socialEntries.map(([network, url]) => (
                  <a
                    key={network}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="capitalize text-teal-200 underline hover:text-white"
                  >
                    {network}
                  </a>
                ))}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-white/15">
              <Link
                href="/admin"
                className="text-xs font-medium text-slate-200 hover:text-white underline"
              >
                Administrator Portal
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 flex flex-col gap-2 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.academy_name}. All rights reserved.</p>
          <p>
            Official NCERT credit: National Council of Educational Research and Training (ncert.nic.in).
          </p>
        </div>
      </div>
    </footer>
  );
}

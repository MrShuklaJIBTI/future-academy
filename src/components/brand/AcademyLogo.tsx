import React from "react";

interface AcademyLogoProps {
  academyName: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  onDarkSurface?: boolean;
}

export function AcademyLogo({
  academyName,
  logoUrl,
  size = "md",
  onDarkSurface = false,
}: AcademyLogoProps) {
  const iconDimension = size === "sm" ? 36 : size === "lg" ? 54 : 44;
  const resolvedSrc = logoUrl || "/images/future-academy-logo.jpg";

  const words = academyName.trim().split(/\s+/);
  const firstWord = words[0] || "FUTURE";
  const restWords = words.slice(1).join(" ") || "ACADEMY";

  return (
    <span className="inline-flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={`${academyName} logo`}
        width={iconDimension}
        height={iconDimension}
        className="rounded-full object-cover border border-slate-200 dark:border-slate-600 bg-white p-0.5 shrink-0 shadow-xs"
        style={{ width: iconDimension, height: iconDimension }}
      />
      <span className="flex flex-col leading-none">
        <span className="text-base sm:text-lg font-extrabold tracking-tight">
          <span
            className={
              onDarkSurface
                ? "text-rose-300"
                : "text-[#8E1126] dark:text-rose-400"
            }
          >
            {firstWord}
          </span>{" "}
          <span
            className={
              onDarkSurface
                ? "text-teal-200"
                : "text-[#084C5C] dark:text-teal-300"
            }
          >
            {restWords}
          </span>
        </span>
        <span
          className={`text-[10px] font-semibold tracking-widest uppercase mt-1 ${
            onDarkSurface
              ? "text-slate-300"
              : "text-slate-600 dark:text-slate-400"
          }`}
        >
          Learn · Grow · Excel
        </span>
      </span>
    </span>
  );
}

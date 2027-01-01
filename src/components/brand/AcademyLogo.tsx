import React from "react";

interface AcademyLogoProps {
  academyName: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
}

export function AcademyLogo({
  academyName,
  logoUrl,
  size = "md",
}: AcademyLogoProps) {
  const iconDimension = size === "sm" ? 32 : size === "lg" ? 44 : 38;

  return (
    <span className="inline-flex items-center gap-2.5">
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logoUrl}
          alt={`${academyName} logo`}
          width={iconDimension}
          height={iconDimension}
          className="rounded-md object-contain border border-slate-200 bg-white"
          style={{ width: iconDimension, height: iconDimension }}
        />
      ) : (
        <svg
          width={iconDimension}
          height={iconDimension}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0"
        >
          <rect width="40" height="40" rx="6" fill="#0B1F44" />
          <path
            d="M10 12.5C10 11.1193 11.1193 10 12.5 10H20V30H12.5C11.1193 30 10 28.8807 10 27.5V12.5Z"
            fill="#1E40AF"
          />
          <path
            d="M20 10H27.5C28.8807 10 30 11.1193 30 12.5V27.5C30 28.8807 28.8807 30 27.5 30H20V10Z"
            fill="#FFFFFF"
          />
          <path d="M23 10H27V21L25 19L23 21V10Z" fill="#C81E2B" />
          <rect x="12.5" y="14" width="5" height="1.8" rx="0.9" fill="#FFFFFF" />
          <rect x="12.5" y="18" width="5" height="1.8" rx="0.9" fill="#FFFFFF" />
          <rect x="12.5" y="22" width="3.5" height="1.8" rx="0.9" fill="#FFFFFF" />
        </svg>
      )}
      <span className="flex flex-col leading-none">
        <span className="text-base sm:text-lg font-bold tracking-tight text-[#0B1F44]">
          {academyName}
        </span>
        <span className="text-[11px] font-medium tracking-wide text-slate-600 uppercase mt-0.5">
          Classes 9–12 · Math &amp; Science
        </span>
      </span>
    </span>
  );
}

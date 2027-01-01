"use client";

import React, { useState } from "react";
import { CheckCircle2, Loader2, Trash2, Upload } from "lucide-react";
import type { WebsiteSettings } from "@/types/database";

export function SettingsManager({
  initialSettings,
}: {
  initialSettings: WebsiteSettings;
}) {
  const [academyName, setAcademyName] = useState(initialSettings.academy_name);
  const [tagline, setTagline] = useState(initialSettings.tagline);
  const [logoUrl, setLogoUrl] = useState<string | null>(initialSettings.logo_url);
  const [aboutTitle, setAboutTitle] = useState(initialSettings.about_title);
  const [aboutContent, setAboutContent] = useState(initialSettings.about_content);
  const [contactPhone, setContactPhone] = useState(initialSettings.contact_phone);
  const [whatsappNumber, setWhatsappNumber] = useState(initialSettings.whatsapp_number);
  const [contactEmail, setContactEmail] = useState(initialSettings.contact_email);
  const [address, setAddress] = useState(initialSettings.address);
  const [googleMapsUrl, setGoogleMapsUrl] = useState(initialSettings.google_maps_url);
  const [googleMapsEmbedUrl, setGoogleMapsEmbedUrl] = useState(
    initialSettings.google_maps_embed_url
  );
  const [operatingHours, setOperatingHours] = useState(initialSettings.operating_hours);
  const [youtube, setYoutube] = useState(initialSettings.social_links?.youtube || "");
  const [instagram, setInstagram] = useState(initialSettings.social_links?.instagram || "");
  const [facebook, setFacebook] = useState(initialSettings.social_links?.facebook || "");
  const [telegram, setTelegram] = useState(initialSettings.social_links?.telegram || "");

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          academyName,
          tagline,
          aboutTitle,
          aboutContent,
          contactPhone,
          whatsappNumber,
          contactEmail,
          address,
          googleMapsUrl,
          googleMapsEmbedUrl,
          operatingHours,
          socialLinks: {
            youtube,
            instagram,
            facebook,
            telegram,
          },
        }),
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        const firstDetail = payload?.error?.details
          ? Object.values(payload.error.details).flat()[0]
          : null;
        setErrorMessage(
          String(firstDetail || payload?.error?.message || "Failed to save settings.")
        );
        return;
      }
      setStatusMessage("Website settings saved successfully.");
    } catch {
      setErrorMessage("Network error while saving website settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/settings/logo", {
        method: "POST",
        body: fd,
      });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Failed to upload logo.");
        return;
      }
      setLogoUrl(payload.data.settings.logo_url);
      setStatusMessage("Academy logo uploaded successfully.");
    } catch {
      setErrorMessage("Network error while uploading logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleResetLogo() {
    setUploadingLogo(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/admin/settings/logo", { method: "DELETE" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        setErrorMessage(payload?.error?.message || "Unable to reset logo.");
        return;
      }
      setLogoUrl(null);
      setStatusMessage("Reverted to default FUTURE ACADEMY vector logo.");
    } catch {
      setErrorMessage("Network error while resetting logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {statusMessage && (
        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {errorMessage}
        </div>
      )}

      {/* Logo Upload Card */}
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-[#0B1F44]">Academy Logo</h2>
        <p className="mt-1 text-xs text-slate-600">
          Upload a PNG, JPEG, or WebP logo (max 2 MB), or keep the default Blue/Red/White
          FUTURE ACADEMY emblem.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="Current academy logo"
              className="h-16 w-16 rounded-md border border-slate-200 object-contain bg-white p-1"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 text-[11px] font-semibold text-slate-500">
              Default SVG
            </div>
          )}

          <label className="inline-flex items-center gap-2 rounded-md bg-[#0B1F44] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer">
            {uploadingLogo ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            <span>{uploadingLogo ? "Uploading..." : "Upload New Logo"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => void handleLogoUpload(e)}
              className="hidden"
            />
          </label>

          {logoUrl && (
            <button
              type="button"
              onClick={() => void handleResetLogo()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-[#C81E2B] hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Custom Logo
            </button>
          )}
        </div>
      </section>

      {/* Main Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-lg border border-slate-200 bg-white p-6 space-y-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Academy Name
            </label>
            <input
              type="text"
              required
              value={academyName}
              onChange={(e) => setAcademyName(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tagline
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-bold text-[#0B1F44]">About Us Section</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              About Heading
            </label>
            <input
              type="text"
              required
              value={aboutTitle}
              onChange={(e) => setAboutTitle(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              About Content (Editable Academy Introduction)
            </label>
            <textarea
              rows={5}
              value={aboutContent}
              onChange={(e) => setAboutContent(e.target.value)}
              placeholder="Write genuine details about FUTURE ACADEMY's teaching approach, batches, and values..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-bold text-[#0B1F44]">Contact &amp; Location</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                WhatsApp Number (10-digit Indian Mobile)
              </label>
              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="info@example.com"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Institute Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Operating Hours
              </label>
              <textarea
                rows={2}
                value={operatingHours}
                onChange={(e) => setOperatingHours(e.target.value)}
                placeholder="Mon–Sat: 8:00 AM – 7:00 PM"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Maps Link (https://...)
              </label>
              <input
                type="url"
                value={googleMapsUrl}
                onChange={(e) => setGoogleMapsUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Google Maps Embed URL (https://www.google.com/maps/embed?...)
              </label>
              <input
                type="url"
                value={googleMapsEmbedUrl}
                onChange={(e) => setGoogleMapsEmbedUrl(e.target.value)}
                placeholder="https://www.google.com/maps/embed?pb=..."
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-bold text-[#0B1F44]">Social Media Links</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="url"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              placeholder="YouTube URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="Instagram URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={facebook}
              onChange={(e) => setFacebook(e.target.value)}
              placeholder="Facebook URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              placeholder="Telegram URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-md bg-[#C81E2B] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#A61722] disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Website Settings
          </button>
        </div>
      </form>
    </div>
  );
}

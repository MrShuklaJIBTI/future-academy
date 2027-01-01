import { requireAdminApi } from "@/lib/auth/admin";
import { jsonError, jsonOk } from "@/lib/security/http";
import { websiteSettingsSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.context.supabase
    .from("website_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return jsonError("Unable to load website settings.", 500);
  }

  return jsonOk({ settings: data });
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const parsed = websiteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    const details: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path.join(".") || "settings";
      details[k] = details[k] || [];
      details[k].push(issue.message);
    }
    return jsonError("Please correct invalid settings fields.", 400, details);
  }

  const { data, error } = await auth.context.supabase
    .from("website_settings")
    .upsert(
      {
        id: 1,
        academy_name: parsed.data.academyName,
        tagline: parsed.data.tagline,
        about_title: parsed.data.aboutTitle,
        about_content: parsed.data.aboutContent,
        contact_phone: parsed.data.contactPhone,
        whatsapp_number: parsed.data.whatsappNumber,
        contact_email: parsed.data.contactEmail,
        address: parsed.data.address,
        google_maps_url: parsed.data.googleMapsUrl,
        google_maps_embed_url: parsed.data.googleMapsEmbedUrl,
        operating_hours: parsed.data.operatingHours,
        social_links: parsed.data.socialLinks,
        updated_by: auth.context.admin.id,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error || !data) {
    return jsonError("Unable to save website settings.", 500);
  }

  return jsonOk({ settings: data });
}

/**
 * Secure initial administrator provisioning script.
 * Usage:
 *   Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 *   ADMIN_PROVISION_EMAIL, ADMIN_PROVISION_PASSWORD, ADMIN_PROVISION_NAME
 *   (or pass --email --password --name)
 *   then run: npm run provision-admin
 */
import { createClient } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function getArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  return undefined;
}

const WEAK_PASSWORDS = new Set([
  "admin123",
  "password",
  "password123",
  "12345678",
  "futureacademy",
  "admin@123",
]);

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }

  const email = (getArg("--email") || process.env.ADMIN_PROVISION_EMAIL || "").trim().toLowerCase();
  const password = getArg("--password") || process.env.ADMIN_PROVISION_PASSWORD || "";
  const fullName = (getArg("--name") || process.env.ADMIN_PROVISION_NAME || "").trim();

  if (!email || !email.includes("@")) {
    console.error("Valid administrator email is required (--email or ADMIN_PROVISION_EMAIL).");
    process.exit(1);
  }

  if (
    password.length < 8 ||
    WEAK_PASSWORDS.has(password.toLowerCase()) ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password) ||
    !/[0-9]/.test(password)
  ) {
    console.error(
      "Password must be at least 8 characters and include uppercase, lowercase, and numeric characters."
    );
    process.exit(1);
  }

  if (fullName.length < 2) {
    console.error("Administrator full name is required (--name or ADMIN_PROVISION_NAME).");
    process.exit(1);
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listError } = await adminClient.auth.admin.listUsers();
  if (listError) {
    console.error("Failed to query Supabase Auth users:", listError.message);
    process.exit(1);
  }

  let userId = listData.users.find((u) => u.email?.toLowerCase() === email)?.id;

  if (!userId) {
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (createErr || !created.user) {
      console.error("Failed to create Auth user:", createErr?.message || "Unknown error");
      process.exit(1);
    }
    userId = created.user.id;
    console.log(`Created Auth user for ${email} (${userId}).`);
  } else {
    console.log(`Found existing Auth user for ${email} (${userId}). Ensuring admin role...`);
  }

  const { error: upsertErr } = await adminClient.from("admin_users").upsert(
    {
      id: userId,
      email,
      full_name: fullName,
      role: "super_admin",
      is_active: true,
    },
    { onConflict: "id" }
  );

  if (upsertErr) {
    console.error("Failed to register user in admin_users:", upsertErr.message);
    process.exit(1);
  }

  console.log(`Administrator provisioned successfully: ${email} (role: super_admin).`);
}

main().catch((err) => {
  console.error("Unexpected provisioning failure:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});

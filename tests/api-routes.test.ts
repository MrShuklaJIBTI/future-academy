import { describe, expect, it, vi, beforeEach } from "vitest";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as adminDashboardGet } from "@/app/api/admin/dashboard/route";
import { GET as adminAdminsGet, POST as adminAdminsPost } from "@/app/api/admin/admins/route";
import { GET as adminEnquiriesGet } from "@/app/api/admin/enquiries/route";
import { PUT as adminSettingsPut } from "@/app/api/admin/settings/route";
import { POST as enquiriesPost } from "@/app/api/enquiries/route";
import { POST as startTestPost } from "@/app/api/tests/[id]/start/route";
import { POST as submitTestPost } from "@/app/api/tests/[id]/submit/route";
import { GET as resourceFileGet } from "@/app/api/resources/[id]/file/route";
import * as envMod from "@/lib/env";
import * as serverMod from "@/lib/supabase/server";
import * as authMod from "@/lib/auth/admin";
import { resetRateLimitBucketsForTest } from "@/lib/security/rate-limit";
import { hashAttemptToken } from "@/lib/tests/scoring";

describe("API Route security, validation, and end-to-end handler behavior", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    resetRateLimitBucketsForTest();
  });

  it("returns health status without leaking secrets", async () => {
    const res = await healthGet(new Request("http://localhost:3000/api/health"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(typeof body.data.supabaseConfigured).toBe("boolean");
  });

  it("rejects unauthenticated requests to admin endpoints with 401/503", async () => {
    const req1 = new Request("http://localhost:3000/api/admin/dashboard");
    const res1 = await adminDashboardGet(req1);
    expect([401, 503]).toContain(res1.status);

    const req2 = new Request("http://localhost:3000/api/admin/enquiries");
    const res2 = await adminEnquiriesGet(req2);
    expect([401, 503]).toContain(res2.status);
  });

  it("rejects cross-origin state-changing requests with 403", async () => {
    const crossOriginPut = new Request("http://localhost:3000/api/admin/settings", {
      method: "PUT",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });
    const res = await adminSettingsPut(crossOriginPut);
    expect(res.status).toBe(403);

    const crossOriginEnquiry = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "https://evil.example",
        "content-type": "application/json",
      },
      body: JSON.stringify({}),
    });
    const res2 = await enquiriesPost(crossOriginEnquiry);
    expect(res2.status).toBe(403);
  });

  it("saves valid admission enquiry and prepares WhatsApp click-to-chat URL", async () => {
    vi.spyOn(envMod, "isSupabaseAdminConfigured").mockReturnValue(true);

    const insertMock = vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        single: vi.fn().mockResolvedValue({
          data: { id: "enq-123", created_at: "2027-01-01T10:00:00Z" },
          error: null,
        }),
      }),
    });

    const settingsSelectMock = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        maybeSingle: vi.fn().mockResolvedValue({
          data: { academy_name: "FUTURE ACADEMY", whatsapp_number: "9876543210" },
          error: null,
        }),
      }),
    });

    vi.spyOn(serverMod, "createAdminSupabaseClient").mockReturnValue({
      from: (table: string) => {
        if (table === "admission_enquiries") return { insert: insertMock };
        return { select: settingsSelectMock };
      },
    } as never);

    const req = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        studentName: "Ananya Verma",
        parentName: "Suresh Verma",
        contactNumber: "+91 9876543210",
        currentClass: "Class 10",
        interestedSubject: "Mathematics & Science",
      }),
    });

    const res = await enquiriesPost(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.enquiryId).toBe("enq-123");
    expect(body.data.whatsappConfigured).toBe(true);
    expect(body.data.whatsappUrl).toContain("https://wa.me/919876543210?text=");
  });

  it("never exposes correct answers or explanations when starting a test", async () => {
    vi.spyOn(envMod, "isSupabaseAdminConfigured").mockReturnValue(true);

    const testId = "11111111-1111-4111-8111-111111111111";
    const questionId = "22222222-2222-4222-8222-222222222222";

    vi.spyOn(serverMod, "createAdminSupabaseClient").mockReturnValue({
      from: (table: string) => {
        if (table === "tests") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: testId,
                      chapter_id: "33333333-3333-4333-8333-333333333333",
                      title: "Algebra Quiz",
                      description: "Chapter 1",
                      duration_minutes: 15,
                      marks_per_question: 2,
                      negative_marking_enabled: false,
                      negative_marks_per_question: 0,
                      is_published: true,
                      chapters: { is_published: true, chapter_number: 1, title: "Algebra" },
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "questions") {
          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  order: async () => ({
                    data: [
                      {
                        id: questionId,
                        test_id: testId,
                        question_text: "Solve x + 2 = 5",
                        marks: null,
                        display_order: 0,
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "answer_options") {
          return {
            select: () => ({
              in: () => ({
                order: async () => ({
                  data: [
                    { id: "opt-a", question_id: questionId, option_label: "A", option_text: "2", display_order: 1 },
                    { id: "opt-b", question_id: questionId, option_label: "B", option_text: "3", display_order: 2 },
                    { id: "opt-c", question_id: questionId, option_label: "C", option_text: "4", display_order: 3 },
                    { id: "opt-d", question_id: questionId, option_label: "D", option_text: "5", display_order: 4 },
                  ],
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          insert: () => ({
            select: () => ({
              single: async () => ({
                data: {
                  id: "44444444-4444-4444-8444-444444444444",
                  started_at: "2027-01-01T10:00:00Z",
                  expires_at: "2027-01-01T10:15:00Z",
                },
                error: null,
              }),
            }),
          }),
        };
      },
    } as never);

    const req = new Request(`http://localhost:3000/api/tests/${testId}/start`, {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({ studentName: "Kabir Singh", studentClass: "Class 9" }),
    });

    const res = await startTestPost(req, { params: Promise.resolve({ id: testId }) });
    expect(res.status).toBe(201);
    const rawText = await res.text();
    expect(rawText).not.toContain("is_correct");
    expect(rawText).not.toContain("explanation");
  });

  it("rejects duplicate test submissions with 409 Conflict", async () => {
    vi.spyOn(envMod, "isSupabaseAdminConfigured").mockReturnValue(true);

    const testId = "11111111-1111-4111-8111-111111111111";
    const attemptId = "44444444-4444-4444-8444-444444444444";
    const rawToken = "a".repeat(64);
    const tokenHash = hashAttemptToken(rawToken);

    vi.spyOn(serverMod, "createAdminSupabaseClient").mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: attemptId,
                    test_id: testId,
                    attempt_token_hash: tokenHash,
                    status: "submitted",
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      }),
    } as never);

    const req = new Request(`http://localhost:3000/api/tests/${testId}/submit`, {
      method: "POST",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        attemptId,
        attemptToken: rawToken,
        autoSubmitted: false,
        answers: [],
      }),
    });

    const res = await submitTestPost(req, { params: Promise.resolve({ id: testId }) });
    expect(res.status).toBe(409);
  });

  it("blocks unauthenticated access to unpublished PDF resources", async () => {
    vi.spyOn(envMod, "isSupabaseAdminConfigured").mockReturnValue(true);
    vi.spyOn(authMod, "getAuthenticatedAdmin").mockResolvedValue(null);

    const resId = "55555555-5555-4555-8555-555555555555";
    vi.spyOn(serverMod, "createAdminSupabaseClient").mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: resId,
                title: "Draft Notes",
                file_path: "chapters/ch1/draft.pdf",
                file_name: "draft.pdf",
                mime_type: "application/pdf",
                is_published: false,
                chapter_id: "ch1",
                chapters: { is_published: true },
              },
              error: null,
            }),
          }),
        }),
      }),
    } as never);

    const req = new Request(`http://localhost:3000/api/resources/${resId}/file`);
    const res = await resourceFileGet(req, { params: Promise.resolve({ id: resId }) });
    expect(res.status).toBe(404);
  });

  it("restricts /api/admin/admins to super_admin only", async () => {
    vi.spyOn(authMod, "requireAdminApi").mockResolvedValue({
      ok: true,
      context: {
        user: { id: "u1" } as never,
        admin: {
          id: "u1",
          email: "regular@example.com",
          full_name: "Regular Admin",
          role: "admin",
          is_active: true,
          created_at: "",
          updated_at: "",
        },
        supabase: {} as never,
      },
    });

    const getRes = await adminAdminsGet(new Request("http://localhost:3000/api/admin/admins"));
    expect(getRes.status).toBe(403);

    const postRes = await adminAdminsPost(
      new Request("http://localhost:3000/api/admin/admins", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      })
    );
    expect(postRes.status).toBe(403);
  });
});

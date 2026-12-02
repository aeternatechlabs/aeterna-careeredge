import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { ServerAiService } from "@/lib/ai/provider";
import { checkEntitlement } from "@/lib/monetization/entitlements";
import type { FullResumeData } from "@/lib/resume/types";
import { cleanBulletText, cleanMojibake } from "@/lib/resume/sanitizer";

export const dynamic = "force-dynamic";

export interface ResumeAssistSuggestion {
  id: string;
  sectionId: string;
  sectionTitle: string;
  entryId?: string;
  bulletId?: string;
  originalText: string;
  suggestedText: string;
  reason: string;
}

interface AiAssistRaw {
  assistantMessage?: string;
  suggestions?: Array<{
    sectionId?: string;
    sectionTitle?: string;
    entryId?: string;
    bulletId?: string;
    originalText?: string;
    suggestedText?: string;
    reason?: string;
  }>;
  missingQualifications?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session || !session.userId) {
      return NextResponse.json(
        { error: "Authentication required to use the AI Resume Assistant." },
        { status: 401 }
      );
    }

    const entitlement = await checkEntitlement(session.userId, "RESUME_REVIEW");
    if (!entitlement.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: entitlement.reason,
          code: "QUOTA_EXHAUSTED",
          meter: entitlement.meter,
          planName: entitlement.plan.displayName,
        },
        { status: 402 }
      );
    }

    const body = await req.json();
    const {
      resumeData,
      prompt,
      jobDescription = "",
    }: {
      resumeData?: FullResumeData;
      prompt?: string;
      jobDescription?: string;
    } = body;

    if (!resumeData || !Array.isArray(resumeData.sections) || !prompt?.trim()) {
      return NextResponse.json(
        { error: "Valid resume data and prompt are required." },
        { status: 400 }
      );
    }

    const compactSections = resumeData.sections.map((s) => ({
      sectionId: s.id,
      type: s.type,
      title: s.customTitle,
      entries: s.entries.map((e) => ({
        entryId: e.id,
        title: e.title || "",
        subtitle: e.subtitle || "",
        text: e.text || "",
        bullets: e.bullets.map((b) => ({
          bulletId: b.id,
          text: b.text,
        })),
      })),
    }));

    const ai = new ServerAiService();
    const aiResponse = await ai.generateStructuredAdvice<AiAssistRaw>({
      operation: "RESUME_REVIEW",
      userId: session.userId,
      studentContext: {
        name: resumeData.contactInfo?.name || session.name || "Student",
        skills: [],
      },
      modelTier:
        prompt.length > 90 || jobDescription.trim().length > 40
          ? "QUALITY"
          : "FAST",
      schemaDescription:
        "JSON object with assistantMessage (string), suggestions (array of { sectionId, sectionTitle, entryId, bulletId, originalText, suggestedText, reason }), and missingQualifications (string[])",
      customPrompt: `You are CareerEdge AI Resume Assistant helping a student improve their resume truthfully.
USER REQUEST: "${prompt.trim()}"
TARGET ROLE: "${resumeData.targetRole || "General"}"
DOMAIN: "${resumeData.domainName || "General"}"
${jobDescription.trim() ? `TARGET JOB DESCRIPTION:\n"""\n${jobDescription.trim().slice(0, 2500)}\n"""` : ""}

CURRENT RESUME SECTIONS:
${JSON.stringify(compactSections)}

CRITICAL TRUTHFULNESS RULES:
1. NEVER invent work experience, job titles, companies, degrees, academic scores, certifications, skills, project outcomes, awards, employment dates, or fake numbers/percentages.
2. You may ONLY improve wording, clarity, action verbs, structure, and ATS relevance of facts already present in CURRENT RESUME SECTIONS.
3. For each proposed edit, include the exact sectionId, sectionTitle, entryId (and bulletId if editing a bullet), originalText, suggestedText, and a concise reason explaining why it helps.
4. If the user asks to tailor for a job description and qualifications are missing from their resume, list them honestly in missingQualifications instead of adding them to suggestions.
5. Keep assistantMessage friendly, clear, and concise (2-4 sentences).`,
    });

    if (!aiResponse.success || !aiResponse.data) {
      const rawErr = aiResponse.error || "";
      const isRateLimit = /429|rate_limit|rate limit/i.test(rawErr);
      return NextResponse.json(
        {
          ok: false,
          integrationReady: true,
          error: isRateLimit
            ? "AI rate limit reached on the current provider tier. Please wait ~20 seconds and click Retry, or continue editing manually."
            : rawErr ||
              "AI assistant provider is currently unavailable. You can continue editing manually or retry.",
        },
        { status: isRateLimit ? 429 : 503 }
      );
    }

    const raw = aiResponse.data;
    const suggestions: ResumeAssistSuggestion[] = Array.isArray(raw.suggestions)
      ? raw.suggestions
          .filter((s) => s && s.suggestedText && s.sectionId)
          .map((s, idx) => ({
            id: `sug_${Date.now()}_${idx}`,
            sectionId: String(s.sectionId),
            sectionTitle: cleanMojibake(String(s.sectionTitle || "Section")),
            entryId: s.entryId ? String(s.entryId) : undefined,
            bulletId: s.bulletId ? String(s.bulletId) : undefined,
            originalText: cleanMojibake(String(s.originalText || "")),
            suggestedText: cleanBulletText(cleanMojibake(String(s.suggestedText || ""))),
            reason: cleanMojibake(String(s.reason || "Improves clarity and ATS impact.")),
          }))
      : [];

    const missingQualifications = Array.isArray(raw.missingQualifications)
      ? raw.missingQualifications.map((q) => cleanMojibake(String(q))).filter(Boolean)
      : [];

    return NextResponse.json({
      ok: true,
      assistantMessage: cleanMojibake(
        raw.assistantMessage ||
          "Here are suggested improvements grounded in your verified information. Review each change below before applying."
      ),
      suggestions,
      missingQualifications,
    });
  } catch (err) {
    console.error("[Studio Assist POST Error]:", err);
    return NextResponse.json(
      { error: "Unexpected error generating AI resume assistance." },
      { status: 500 }
    );
  }
}

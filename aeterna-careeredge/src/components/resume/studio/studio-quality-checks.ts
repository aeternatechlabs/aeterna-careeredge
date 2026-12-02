import type { FullResumeData, SectionType } from "@/lib/resume/types";

export interface ResumeQualityCheck {
  id: string;
  status: "pass" | "attention";
  title: string;
  explanation: string;
  targetSection?: SectionType | "contact";
}

/**
 * Deterministic, plain-English ATS & readability checks.
 * Never fabricates an arbitrary percentage score.
 */
export function evaluateResumeQuality(
  data: FullResumeData
): ResumeQualityCheck[] {
  const checks: ResumeQualityCheck[] = [];

  // 1. Contact Information
  const missingContact: string[] = [];
  if (!data.contactInfo.name.trim()) missingContact.push("full name");
  if (!data.contactInfo.email.trim()) missingContact.push("email");
  if (!data.contactInfo.phone.trim()) missingContact.push("phone number");
  if (!data.contactInfo.location.trim()) missingContact.push("location");

  checks.push({
    id: "contact",
    status: missingContact.length === 0 ? "pass" : "attention",
    title:
      missingContact.length === 0
        ? "Contact information complete"
        : "Missing contact information",
    explanation:
      missingContact.length === 0
        ? "Name, email, phone, and location are all present."
        : `Add your ${missingContact.join(", ")} so recruiters can reach you.`,
    targetSection: "contact",
  });

  // 2. Professional Summary
  const summarySec = data.sections.find((s) => s.type === "summary" && s.visible);
  const summaryText = summarySec?.entries[0]?.text?.trim() || "";
  checks.push({
    id: "summary",
    status: summaryText.length >= 40 ? "pass" : "attention",
    title:
      summaryText.length >= 40
        ? "Professional summary ready"
        : "Professional summary is missing or too short",
    explanation:
      summaryText.length >= 40
        ? "A clear 2–3 sentence summary helps recruiters scan your target role quickly."
        : "Add a short 2–3 sentence summary highlighting your field and strengths.",
    targetSection: "summary",
  });

  // 3. Experience Descriptions
  const expSec = data.sections.find((s) => s.type === "experience" && s.visible);
  const expEntries = expSec?.entries || [];
  const hasThinBullets = expEntries.some(
    (e) => e.bullets.length === 0 || e.bullets.some((b) => b.text.trim().length < 20)
  );
  checks.push({
    id: "experience",
    status:
      expEntries.length === 0 || !hasThinBullets ? "pass" : "attention",
    title:
      expEntries.length === 0
        ? "No work experience listed (okay for freshers)"
        : hasThinBullets
          ? "Some experience descriptions are brief"
          : "Experience descriptions are clear",
    explanation:
      expEntries.length === 0
        ? "If you have internships or part-time roles, adding them strengthens your profile."
        : hasThinBullets
          ? "Expand short bullet points to explain what you did and what resulted."
          : "Your experience entries include clear, scannable bullet points.",
    targetSection: "experience",
  });

  // 4. Skills / Keywords
  const skillsSec = data.sections.find((s) => s.type === "skills" && s.visible);
  const skillCount = (skillsSec?.entries || []).reduce(
    (acc, e) => acc + (e.tags?.length || (e.title ? 1 : 0)),
    0
  );
  checks.push({
    id: "skills",
    status: skillCount >= 4 ? "pass" : "attention",
    title:
      skillCount >= 4
        ? `${skillCount} skills listed`
        : "Add more relevant skills",
    explanation:
      skillCount >= 4
        ? "Skills are grouped cleanly for ATS keyword matching."
        : "Include at least 4–8 domain or tool skills that match your target role.",
    targetSection: "skills",
  });

  // 5. Length / Readability
  const totalWords = data.sections.reduce((sum, s) => {
    const entryWords = s.entries.reduce((es, e) => {
      const text = [
        e.title,
        e.subtitle,
        e.text,
        ...(e.tags || []),
        ...e.bullets.map((b) => b.text),
      ]
        .filter(Boolean)
        .join(" ");
      return es + text.split(/\s+/).filter(Boolean).length;
    }, 0);
    return sum + entryWords;
  }, 0);

  checks.push({
    id: "length",
    status: totalWords <= 650 ? "pass" : "attention",
    title:
      totalWords <= 650
        ? `Concise length (~${totalWords} words)`
        : `Resume may exceed 1 page (~${totalWords} words)`,
    explanation:
      totalWords <= 650
        ? "Good length for a clean, easy-to-scan student or early-career resume."
        : "Consider tightening older bullet points or enabling 'Fit to 1 Page'.",
  });

  return checks;
}

"use client";

import React, { useState } from "react";
import { CheckCircle2, ExternalLink, Link2, Plus, Trash2 } from "lucide-react";
import { ACADEMIC_DOMAINS } from "@/lib/constants/domains";

interface TopicSummary {
  id: string;
  title: string;
  slug: string;
  topicKey: string | null;
}

interface AdminResourceRow {
  id: string;
  title: string;
  provider: string;
  url: string;
  domain: string;
  resourceType: string;
  accessClassification: string;
  reviewStatus: string;
  verificationStatus: string;
  sourceCategory?: string | null;
  topicLinks: TopicSummary[];
}

export function AdminResourcesClient({
  initialResources,
  topics,
}: {
  initialResources: AdminResourceRow[];
  topics: TopicSummary[];
}) {
  const [resources, setResources] = useState<AdminResourceRow[]>(initialResources);
  const [selectedTopicByRes, setSelectedTopicByRes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newProvider, setNewProvider] = useState("");
  const [newDomain, setNewDomain] = useState<string>(ACADEMIC_DOMAINS[1]);
  const [newType, setNewType] = useState("OFFICIAL_DOCS");
  const [newAccess, setNewAccess] = useState("COMPLETELY_FREE");
  const [newTopicId, setNewTopicId] = useState("");

  async function refreshResources() {
    const refresh = await fetch("/api/admin/resources", { credentials: "include" });
    if (refresh.ok) {
      const refreshed = await refresh.json();
      if (Array.isArray(refreshed.resources)) {
        setResources(
          refreshed.resources.map((r: AdminResourceRow & { topicLinks?: Array<{ topic: TopicSummary } | TopicSummary> }) => ({
            ...r,
            topicLinks: (r.topicLinks || []).map((tl) =>
              "topic" in tl ? tl.topic : tl
            ),
          }))
        );
      }
    }
  }

  async function handleAddResource(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim() || !newProvider.trim()) return;
    setBusyId("create");
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/resources", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          url: newUrl.trim(),
          provider: newProvider.trim(),
          domain: newDomain,
          resourceType: newType,
          accessClassification: newAccess,
          topicId: newTopicId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add resource");
      setNewTitle("");
      setNewUrl("");
      setNewProvider("");
      setNewTopicId("");
      await refreshResources();
      setStatusMessage("Resource added as Pending Review.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to add resource");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteResource(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/resources?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        await refreshResources();
        setStatusMessage("Resource removed.");
      }
    } finally {
      setBusyId(null);
    }
  }

  async function saveResourceUpdate(
    resourceId: string,
    patch: {
      accessClassification?: string;
      reviewStatus?: string;
      verificationStatus?: string;
      sourceCategory?: string | null;
      topicId?: string;
    }
  ) {
    setBusyId(resourceId);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/admin/resources", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");

      const refresh = await fetch("/api/admin/resources", { credentials: "include" });
      if (refresh.ok) {
        const refreshed = await refresh.json();
        if (Array.isArray(refreshed.resources)) {
          setResources(
            refreshed.resources.map((r: AdminResourceRow & { topicLinks?: Array<{ topic: TopicSummary } | TopicSummary> }) => ({
              ...r,
              topicLinks: (r.topicLinks || []).map((tl) =>
                "topic" in tl ? tl.topic : tl
              ),
            }))
          );
        }
      }
      setStatusMessage("Resource updated.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to update resource");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#FFF8F0] p-6 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="space-y-1 border-b border-[#E6D6CE] pb-4">
          <h1 className="text-2xl font-bold text-[#2B1B1B]">
            Admin Resource Curation &amp; Topic Attachment
          </h1>
          <p className="text-sm text-[#59413F]">
            Review seeded resources, set free/paid access classification, publish verified links, and attach them to roadmap topics.
          </p>
        </header>

        {statusMessage && (
          <div
            role="status"
            className="rounded-xl border border-[#E6D6CE] bg-white px-4 py-2.5 text-xs font-semibold text-[#2B1B1B]"
          >
            {statusMessage}
          </div>
        )}

        {/* Add New Curated Resource Form */}
        <form
          onSubmit={(e) => void handleAddResource(e)}
          className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-3"
        >
          <p className="text-xs font-bold text-[#2B1B1B] inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5 text-[#7A0F1F]" />
            <span>Add Curated Resource (starts in Pending Review)</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Resource title"
              required
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-3 text-xs"
            />
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://verified-url..."
              required
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-3 text-xs"
            />
            <input
              type="text"
              value={newProvider}
              onChange={(e) => setNewProvider(e.target.value)}
              placeholder="Provider (e.g. MDN, Coursera)"
              required
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-3 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <select
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs bg-white"
            >
              {ACADEMIC_DOMAINS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs bg-white"
            >
              <option value="OFFICIAL_DOCS">Official Docs</option>
              <option value="FREE_COURSE">Course</option>
              <option value="VIDEO">Video</option>
              <option value="ARTICLE">Article</option>
              <option value="PRACTICE">Practice</option>
            </select>
            <select
              value={newAccess}
              onChange={(e) => setNewAccess(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs bg-white"
            >
              <option value="COMPLETELY_FREE">Completely Free</option>
              <option value="FREE_ACCOUNT_REQUIRED">Free Account Required</option>
              <option value="FREE_WITH_PAID_CERT">Free Content • Paid Cert</option>
              <option value="FREEMIUM">Freemium</option>
              <option value="PAID">Paid</option>
            </select>
            <select
              value={newTopicId}
              onChange={(e) => setNewTopicId(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#D8C5B8] px-2.5 text-xs bg-white"
            >
              <option value="">Optional: attach to topic...</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={busyId === "create"}
            className="min-h-[38px] px-4 rounded-lg bg-[#7A0F1F] hover:bg-[#4C0915] text-white text-xs font-semibold cursor-pointer"
          >
            {busyId === "create" ? "Saving..." : "Add Resource"}
          </button>
        </form>

        <div className="space-y-3">
          {resources.length === 0 ? (
            <div className="rounded-xl border border-[#E6D6CE] bg-white p-6 text-xs text-[#59413F]">
              No learning resources in database yet. Run <code className="font-mono">npx tsx scripts/seed-topic-resources.ts</code> after curating <code className="font-mono">prisma/seeds/topic-resources.json</code>.
            </div>
          ) : (
            resources.map((res) => (
              <div
                key={res.id}
                className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-[#2B1B1B]">{res.title}</h2>
                      <a
                        href={res.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#7A0F1F] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <p className="text-xs text-[#59413F]">
                      {res.provider} &bull; {res.domain} &bull; {res.resourceType} &bull; Verification: {res.verificationStatus}
                    </p>
                    {res.topicLinks.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {res.topicLinks.map((t) => (
                          <span
                            key={t.id}
                            className="inline-flex items-center gap-1 rounded-md bg-[#FFF8F0] border border-[#E6D6CE] px-2 py-0.5 text-[11px] font-medium text-[#2B1B1B]"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                            {t.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Access classification for ${res.title}`}
                      value={res.accessClassification}
                      disabled={busyId === res.id}
                      onChange={(e) =>
                        void saveResourceUpdate(res.id, {
                          accessClassification: e.target.value,
                        })
                      }
                      className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs"
                    >
                      <option value="COMPLETELY_FREE">Completely Free</option>
                      <option value="FREE_ACCOUNT_REQUIRED">Free Account Required</option>
                      <option value="FREE_WITH_PAID_CERT">Free Content • Paid Cert</option>
                      <option value="FREEMIUM">Freemium</option>
                      <option value="PAID">Paid</option>
                      <option value="UNVERIFIED">Unverified</option>
                    </select>

                    <select
                      aria-label={`Resource group for ${res.title}`}
                      value={res.sourceCategory || ""}
                      disabled={busyId === res.id}
                      onChange={(e) =>
                        void saveResourceUpdate(res.id, {
                          sourceCategory: e.target.value || null,
                        })
                      }
                      className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs"
                    >
                      <option value="">Group: Auto (Free/Paid)</option>
                      <option value="RECOMMENDED">Recommended (Editor Pick)</option>
                      <option value="FREE">Free</option>
                      <option value="PAID">Paid / Premium</option>
                    </select>

                    <select
                      aria-label={`Verification status for ${res.title}`}
                      value={res.verificationStatus}
                      disabled={busyId === res.id}
                      onChange={(e) =>
                        void saveResourceUpdate(res.id, {
                          verificationStatus: e.target.value,
                        })
                      }
                      className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs"
                    >
                      <option value="PENDING_REVIEW">Link: Pending</option>
                      <option value="VERIFIED">Link: Verified</option>
                      <option value="NEEDS_RECHECK">Link: Needs Recheck</option>
                      <option value="UNAVAILABLE">Link: Unavailable</option>
                    </select>

                    <select
                      aria-label={`Review status for ${res.title}`}
                      value={res.reviewStatus}
                      disabled={busyId === res.id}
                      onChange={(e) =>
                        void saveResourceUpdate(res.id, { reviewStatus: e.target.value })
                      }
                      className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs font-semibold"
                    >
                      <option value="PENDING_REVIEW">Pending Review</option>
                      <option value="APPROVED">Approved</option>
                      <option value="PUBLISHED">Published</option>
                      <option value="REJECTED">Rejected</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                  </div>
                </div>

                {/* Attach to Roadmap Topic */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F0E4DA]">
                  <select
                    aria-label={`Select topic to attach ${res.title}`}
                    value={selectedTopicByRes[res.id] || ""}
                    onChange={(e) =>
                      setSelectedTopicByRes((prev) => ({
                        ...prev,
                        [res.id]: e.target.value,
                      }))
                    }
                    className="flex-1 min-w-[220px] min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs"
                  >
                    <option value="">Select roadmap topic to attach...</option>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.topicKey || t.slug})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedTopicByRes[res.id] || busyId === res.id}
                    onClick={() =>
                      void saveResourceUpdate(res.id, {
                        topicId: selectedTopicByRes[res.id],
                      })
                    }
                    className="min-h-[36px] px-3 rounded-lg bg-[#7A0F1F] hover:bg-[#4C0915] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Attach to Topic</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${res.title}`}
                    disabled={busyId === res.id}
                    onClick={() => void handleDeleteResource(res.id)}
                    className="min-h-[36px] px-2.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}

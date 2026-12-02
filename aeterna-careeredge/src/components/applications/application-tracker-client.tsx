"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Bell,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  ExternalLink,
  FileText,
  List as ListIcon,
  Loader2,
  Plus,
  Search,
  Table as TableIcon,
  Trash2,
  X,
} from "lucide-react";
import { StudentLayout } from "@/components/layouts/student-layout";
import { normalizeApplicationStatus } from "@/lib/applications/service";

export interface TrackerApplication {
  id: string;
  jobTitle: string;
  companyName: string;
  applicationType: string;
  priority: string;
  jobUrl: string | null;
  location: string | null;
  country: string | null;
  salary: string | null;
  workMode: string | null;
  source: string | null;
  applicationStatus: string;
  appliedDate: string | null;
  deadline: string | null;
  interviewDate: string | null;
  followUpDate: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  notes: string | null;
  requirements: string | null;
  resumeId: string | null;
  sopId: string | null;
  coverLetterNote: string | null;
  updatedAt: string;
}

interface LinkedOption {
  id: string;
  title: string;
}

interface ActivityItem {
  id: string;
  activityType: string;
  title: string;
  detail: string | null;
  createdAt: string;
}

interface TaskItem {
  id: string;
  title: string;
  dueDate: string | null;
  completed: boolean;
}

interface ReminderItem {
  id: string;
  reminderType: string;
  title: string;
  remindAt: string;
  dismissed: boolean;
}

const STATUSES = [
  { id: "INTERESTED", label: "Interested", badge: "bg-stone-100 text-stone-700 border-stone-200" },
  { id: "PREPARING", label: "Preparing", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  { id: "APPLIED", label: "Applied", badge: "bg-blue-50 text-blue-800 border-blue-200" },
  { id: "UNDER_REVIEW", label: "Under Review", badge: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  { id: "ASSESSMENT", label: "Assessment", badge: "bg-violet-50 text-violet-800 border-violet-200" },
  { id: "INTERVIEW", label: "Interview", badge: "bg-purple-50 text-purple-800 border-purple-200" },
  { id: "OFFER_RECEIVED", label: "Offer Received", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  { id: "ACCEPTED", label: "Accepted", badge: "bg-emerald-100 text-emerald-900 border-emerald-300" },
  { id: "REJECTED", label: "Rejected", badge: "bg-red-50 text-red-800 border-red-200" },
  { id: "WITHDRAWN", label: "Withdrawn", badge: "bg-neutral-100 text-neutral-600 border-neutral-200" },
] as const;

const TYPE_LABELS: Record<string, string> = {
  FULL_TIME: "Full-Time Job",
  INTERNSHIP: "Internship",
  UNIVERSITY: "University Admission",
  SCHOLARSHIP: "Scholarship",
  FREELANCE: "Freelance",
  OTHER: "Other",
};

const PRIORITY_BADGES: Record<string, string> = {
  LOW: "bg-stone-100 text-stone-700",
  MEDIUM: "bg-blue-50 text-blue-700",
  HIGH: "bg-amber-50 text-amber-800",
  URGENT: "bg-red-50 text-red-800",
};

const EMPTY_FORM = {
  id: "",
  jobTitle: "",
  companyName: "",
  applicationType: "FULL_TIME",
  priority: "MEDIUM",
  location: "",
  country: "",
  jobUrl: "",
  applicationStatus: "INTERESTED",
  appliedDate: "",
  deadline: "",
  interviewDate: "",
  followUpDate: "",
  salary: "",
  workMode: "ONSITE",
  source: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
  notes: "",
  requirements: "",
  resumeId: "",
  sopId: "",
  coverLetterNote: "",
};

function statusMeta(raw: string) {
  const norm = normalizeApplicationStatus(raw);
  return STATUSES.find((s) => s.id === norm) || STATUSES[0];
}

export function ApplicationTrackerClient({
  studentName,
  initialApplications,
  resumes,
  sops,
}: {
  studentName: string;
  initialApplications: TrackerApplication[];
  resumes: LinkedOption[];
  sops: LinkedOption[];
}) {
  const [apps, setApps] = useState<TrackerApplication[]>(initialApplications);
  const [view, setView] = useState<"KANBAN" | "TABLE" | "CALENDAR" | "LIST" | "ANALYTICS">("KANBAN");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"updated_desc" | "deadline_asc" | "company_asc">("updated_desc");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingForm, setSavingForm] = useState(false);

  // Drag state
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Detail drawer state
  const [selectedApp, setSelectedApp] = useState<TrackerApplication | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDue, setNewTaskDue] = useState("");
  const [newRemTitle, setNewRemTitle] = useState("");
  const [newRemAt, setNewRemAt] = useState("");
  const [newRemType, setNewRemType] = useState("DEADLINE");

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<TrackerApplication | null>(null);

  // Calendar month state
  const [calendarDate, setCalendarDate] = useState(() => new Date());

  const stats = useMemo(() => {
    const total = apps.length;
    let applied = 0;
    let inProgress = 0;
    let interviews = 0;
    let offers = 0;
    let rejected = 0;

    for (const a of apps) {
      const s = normalizeApplicationStatus(a.applicationStatus);
      if (s === "APPLIED") applied++;
      if (["PREPARING", "UNDER_REVIEW", "ASSESSMENT"].includes(s)) inProgress++;
      if (s === "INTERVIEW") interviews++;
      if (["OFFER_RECEIVED", "ACCEPTED"].includes(s)) offers++;
      if (s === "REJECTED") rejected++;
    }
    return { total, applied, inProgress, interviews, offers, rejected };
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = apps.filter((a) => {
      const norm = normalizeApplicationStatus(a.applicationStatus);
      if (typeFilter !== "ALL" && a.applicationType !== typeFilter) return false;
      if (statusFilter !== "ALL" && norm !== statusFilter) return false;
      if (priorityFilter !== "ALL" && a.priority !== priorityFilter) return false;
      if (q) {
        const hay = [a.jobTitle, a.companyName, a.location || "", a.country || ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "company_asc") return a.companyName.localeCompare(b.companyName);
      if (sortBy === "deadline_asc") {
        const da = a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER;
        const db = b.deadline ? new Date(b.deadline).getTime() : Number.MAX_SAFE_INTEGER;
        return da - db;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return list;
  }, [apps, search, typeFilter, statusFilter, priorityFilter, sortBy]);

  const openAddModal = () => {
    setForm(EMPTY_FORM);
    setErrorMsg(null);
    setFormOpen(true);
  };

  const openEditModal = (a: TrackerApplication) => {
    setForm({
      id: a.id,
      jobTitle: a.jobTitle,
      companyName: a.companyName,
      applicationType: a.applicationType || "FULL_TIME",
      priority: a.priority || "MEDIUM",
      location: a.location || "",
      country: a.country || "",
      jobUrl: a.jobUrl || "",
      applicationStatus: normalizeApplicationStatus(a.applicationStatus),
      appliedDate: a.appliedDate ? a.appliedDate.slice(0, 10) : "",
      deadline: a.deadline ? a.deadline.slice(0, 10) : "",
      interviewDate: a.interviewDate ? a.interviewDate.slice(0, 10) : "",
      followUpDate: a.followUpDate ? a.followUpDate.slice(0, 10) : "",
      salary: a.salary || "",
      workMode: a.workMode || "ONSITE",
      source: a.source || "",
      contactName: a.contactName || "",
      contactEmail: a.contactEmail || "",
      contactPhone: a.contactPhone || "",
      notes: a.notes || "",
      requirements: a.requirements || "",
      resumeId: a.resumeId || "",
      sopId: a.sopId || "",
      coverLetterNote: a.coverLetterNote || "",
    });
    setFormOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.jobTitle.trim() || !form.companyName.trim()) {
      setErrorMsg("Role/program title and company/institution are required.");
      return;
    }
    setSavingForm(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          id: form.id || undefined,
          appliedDate: form.appliedDate || null,
          deadline: form.deadline || null,
          interviewDate: form.interviewDate || null,
          followUpDate: form.followUpDate || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save application.");
      const saved: TrackerApplication = {
        ...data,
        appliedDate: data.appliedDate ? String(data.appliedDate) : null,
        deadline: data.deadline ? String(data.deadline) : null,
        interviewDate: data.interviewDate ? String(data.interviewDate) : null,
        followUpDate: data.followUpDate ? String(data.followUpDate) : null,
        updatedAt: String(data.updatedAt || new Date().toISOString()),
      };
      setApps((prev) => {
        const exists = prev.some((x) => x.id === saved.id);
        return exists ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev];
      });
      if (selectedApp?.id === saved.id) setSelectedApp(saved);
      setFormOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save application.");
    } finally {
      setSavingForm(false);
    }
  };

  const handleStatusChange = async (id: string, nextStatus: string) => {
    const prevApps = apps;
    setApps((cur) =>
      cur.map((a) =>
        a.id === id
          ? { ...a, applicationStatus: nextStatus, updatedAt: new Date().toISOString() }
          : a
      )
    );
    if (selectedApp?.id === id) {
      setSelectedApp((cur) => (cur ? { ...cur, applicationStatus: nextStatus } : cur));
    }

    try {
      const res = await fetch(`/api/applications/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status.");
    } catch (err) {
      setApps(prevApps);
      setErrorMsg(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const openDetail = async (app: TrackerApplication) => {
    setSelectedApp(app);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/applications/${encodeURIComponent(app.id)}`);
      if (res.ok) {
        const data = await res.json();
        setActivities(data.activities || []);
        setTasks(data.tasks || []);
        setReminders(data.reminders || []);
      }
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !newNote.trim()) return;
    const res = await fetch(`/api/applications/${encodeURIComponent(selectedApp.id)}/activities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activityType: "NOTE", title: "Note added", detail: newNote.trim() }),
    });
    if (res.ok) {
      const data = await res.json();
      setActivities((prev) => [data.activity, ...prev]);
      setNewNote("");
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !newTaskTitle.trim()) return;
    const res = await fetch(`/api/applications/${encodeURIComponent(selectedApp.id)}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTaskTitle.trim(), dueDate: newTaskDue || null }),
    });
    if (res.ok) {
      const data = await res.json();
      setTasks((prev) => [...prev, data.task]);
      setNewTaskTitle("");
      setNewTaskDue("");
    }
  };

  const handleToggleTask = async (task: TaskItem) => {
    if (!selectedApp) return;
    const res = await fetch(`/api/applications/${encodeURIComponent(selectedApp.id)}/tasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id, completed: !task.completed }),
    });
    if (res.ok) {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t))
      );
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !newRemTitle.trim() || !newRemAt) return;
    const res = await fetch(`/api/applications/${encodeURIComponent(selectedApp.id)}/reminders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reminderType: newRemType,
        title: newRemTitle.trim(),
        remindAt: newRemAt,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setReminders((prev) => [...prev, data.reminder]);
      setNewRemTitle("");
      setNewRemAt("");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/applications/${encodeURIComponent(deleteTarget.id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setApps((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      if (selectedApp?.id === deleteTarget.id) setSelectedApp(null);
      setDeleteTarget(null);
    }
  };

  // Calendar grid helper
  const calendarDays = useMemo(() => {
    const y = calendarDate.getFullYear();
    const m = calendarDate.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: Array<{ day: number | null; events: Array<{ label: string; kind: string; app: TrackerApplication }> }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null, events: [] });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const events: Array<{ label: string; kind: string; app: TrackerApplication }> = [];
      for (const app of apps) {
        if (app.deadline?.startsWith(iso)) events.push({ label: `Deadline: ${app.companyName}`, kind: "DEADLINE", app });
        if (app.interviewDate?.startsWith(iso)) events.push({ label: `Interview: ${app.companyName}`, kind: "INTERVIEW", app });
        if (app.followUpDate?.startsWith(iso)) events.push({ label: `Follow-up: ${app.companyName}`, kind: "FOLLOW_UP", app });
      }
      cells.push({ day: d, events });
    }
    return cells;
  }, [calendarDate, apps]);

  return (
    <StudentLayout userName={studentName}>
      <div className="min-h-screen bg-[#FFFDFB] px-4 py-6 sm:px-8 sm:py-8">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#E6D6CE] pb-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7A0F1F]">
                Application Management
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#2B1B1B] tracking-tight">
                My Applications
              </h1>
              <p className="text-sm text-[#59413F]">
                Keep every opportunity organized, track your progress, and never miss an important deadline.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#7A0F1F] hover:bg-[#5E0B18] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Application
            </button>
          </header>

          {errorMsg && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 flex justify-between">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss"><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* Summary KPI Strip */}
          <section aria-label="Application summary" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Total", value: stats.total },
              { label: "Applied", value: stats.applied },
              { label: "In Progress", value: stats.inProgress },
              { label: "Interviews", value: stats.interviews },
              { label: "Offers", value: stats.offers },
              { label: "Rejected", value: stats.rejected },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-[#E6D6CE] bg-white px-4 py-3">
                <p className="text-[11px] font-medium text-[#59413F]">{k.label}</p>
                <p className="font-heading text-xl font-bold text-[#2B1B1B] mt-0.5">{k.value}</p>
              </div>
            ))}
          </section>

          {/* Controls: View Switcher + Search + Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#E6D6CE] bg-white p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "KANBAN", label: "Kanban", icon: Columns3 },
                  { id: "TABLE", label: "Table", icon: TableIcon },
                  { id: "CALENDAR", label: "Calendar", icon: CalendarIcon },
                  { id: "LIST", label: "List", icon: ListIcon },
                  { id: "ANALYTICS", label: "Analytics", icon: BarChart3 },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setView(t.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      view === t.id
                        ? "bg-[#7A0F1F] text-white"
                        : "text-[#59413F] hover:bg-[#FFF8F0]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#765F5D] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search role or org..."
                  aria-label="Search applications"
                  className="min-h-[36px] w-44 sm:w-52 rounded-lg border border-[#D8C5B8] pl-8 pr-3 text-xs"
                />
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                aria-label="Filter by type"
                className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">All Types</option>
                {Object.entries(TYPE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">All Statuses</option>
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                aria-label="Filter by priority"
                className="min-h-[36px] rounded-lg border border-[#D8C5B8] bg-white px-2.5 text-xs font-medium"
              >
                <option value="ALL">All Priorities</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>

          {/* Empty state for zero applications */}
          {apps.length === 0 && view !== "CALENDAR" ? (
            <div className="rounded-xl border border-[#E6D6CE] bg-white p-12 text-center space-y-3">
              <p className="font-heading text-base font-bold text-[#2B1B1B]">
                No applications tracked yet
              </p>
              <p className="text-xs text-[#59413F] max-w-md mx-auto">
                Add full-time jobs, internships, university admissions, or scholarships to manage deadlines, tasks, and documents in one place.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="min-h-[40px] px-4 rounded-xl bg-[#7A0F1F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Your First Application
              </button>
            </div>
          ) : (
            <>
              {/* KANBAN VIEW */}
              {view === "KANBAN" && (
                <div className="flex gap-3 overflow-x-auto pb-4">
                  {STATUSES.map((stage) => {
                    const colApps = filteredApps.filter(
                      (a) => normalizeApplicationStatus(a.applicationStatus) === stage.id
                    );
                    return (
                      <div
                        key={stage.id}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => {
                          if (draggingId) {
                            void handleStatusChange(draggingId, stage.id);
                            setDraggingId(null);
                          }
                        }}
                        className="w-72 shrink-0 rounded-xl border border-[#E6D6CE] bg-[#FAF6F2] p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-bold text-[#2B1B1B]">{stage.label}</span>
                          <span className="text-[11px] font-semibold text-[#59413F]">
                            {colApps.length}
                          </span>
                        </div>
                        <div className="space-y-2 min-h-[120px]">
                          {colApps.map((app) => (
                            <div
                              key={app.id}
                              draggable
                              onDragStart={() => setDraggingId(app.id)}
                              onDragEnd={() => setDraggingId(null)}
                              onClick={() => void openDetail(app)}
                              className="rounded-xl border border-[#E6D6CE] bg-white p-3 space-y-2 hover:border-[#7A0F1F] cursor-pointer"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-[10px] font-semibold text-[#59413F] uppercase">
                                  {TYPE_LABELS[app.applicationType] || app.applicationType}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    PRIORITY_BADGES[app.priority] || PRIORITY_BADGES.MEDIUM
                                  }`}
                                >
                                  {app.priority}
                                </span>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-[#2B1B1B] line-clamp-1">
                                  {app.jobTitle}
                                </p>
                                <p className="text-[11px] text-[#59413F] line-clamp-1">
                                  {app.companyName}
                                </p>
                              </div>
                              {(app.deadline || app.followUpDate) && (
                                <p className="text-[10px] text-[#765F5D]">
                                  {app.deadline
                                    ? `Deadline: ${new Date(app.deadline).toLocaleDateString()}`
                                    : `Follow-up: ${new Date(app.followUpDate!).toLocaleDateString()}`}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* TABLE VIEW */}
              {view === "TABLE" && (
                <div className="rounded-xl border border-[#E6D6CE] bg-white overflow-x-auto">
                  <div className="px-4 py-2.5 border-b border-[#F0E4DA] flex justify-end">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                      aria-label="Sort table"
                      className="rounded-lg border border-[#D8C5B8] px-2.5 py-1 text-xs"
                    >
                      <option value="updated_desc">Sort: Last Updated</option>
                      <option value="deadline_asc">Sort: Earliest Deadline</option>
                      <option value="company_asc">Sort: Organization (A–Z)</option>
                    </select>
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF6F2] text-[11px] uppercase text-[#59413F] border-b border-[#E6D6CE]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Opportunity</th>
                        <th className="px-4 py-3 font-semibold">Organization</th>
                        <th className="px-4 py-3 font-semibold">Type</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold">Priority</th>
                        <th className="px-4 py-3 font-semibold">Applied</th>
                        <th className="px-4 py-3 font-semibold">Deadline</th>
                        <th className="px-4 py-3 font-semibold">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E4DA]">
                      {filteredApps.map((app) => {
                        const meta = statusMeta(app.applicationStatus);
                        return (
                          <tr
                            key={app.id}
                            onClick={() => void openDetail(app)}
                            className="hover:bg-[#FFF8F0]/50 cursor-pointer"
                          >
                            <td className="px-4 py-3 font-semibold text-[#2B1B1B]">{app.jobTitle}</td>
                            <td className="px-4 py-3 text-[#59413F]">{app.companyName}</td>
                            <td className="px-4 py-3 text-[#59413F]">
                              {TYPE_LABELS[app.applicationType] || app.applicationType}
                            </td>
                            <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                              <select
                                value={meta.id}
                                onChange={(e) => void handleStatusChange(app.id, e.target.value)}
                                aria-label={`Status for ${app.jobTitle}`}
                                className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${meta.badge}`}
                              >
                                {STATUSES.map((s) => (
                                  <option key={s.id} value={s.id}>{s.label}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3">{app.priority}</td>
                            <td className="px-4 py-3 text-[#59413F]">
                              {app.appliedDate ? new Date(app.appliedDate).toLocaleDateString() : "—"}
                            </td>
                            <td className="px-4 py-3 text-[#59413F]">
                              {app.deadline ? new Date(app.deadline).toLocaleDateString() : "—"}
                            </td>
                            <td className="px-4 py-3 text-[#765F5D]">
                              {new Date(app.updatedAt).toLocaleDateString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* LIST VIEW */}
              {view === "LIST" && (
                <div className="divide-y divide-[#E6D6CE] rounded-xl border border-[#E6D6CE] bg-white">
                  {filteredApps.map((app) => {
                    const meta = statusMeta(app.applicationStatus);
                    return (
                      <div
                        key={app.id}
                        onClick={() => void openDetail(app)}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FFF8F0]/40 cursor-pointer"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-heading text-sm font-bold text-[#2B1B1B]">
                              {app.jobTitle}
                            </span>
                            <span className="text-xs text-[#59413F]">at {app.companyName}</span>
                          </div>
                          <p className="text-[11px] text-[#765F5D]">
                            {TYPE_LABELS[app.applicationType] || app.applicationType}
                            {app.location ? ` • ${app.location}` : ""}
                            {app.deadline ? ` • Deadline ${new Date(app.deadline).toLocaleDateString()}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={meta.id}
                            onChange={(e) => void handleStatusChange(app.id, e.target.value)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${meta.badge}`}
                          >
                            {STATUSES.map((s) => (
                              <option key={s.id} value={s.id}>{s.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* CALENDAR VIEW */}
              {view === "CALENDAR" && (
                <div className="rounded-xl border border-[#E6D6CE] bg-white p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                      {calendarDate.toLocaleString("en-US", { month: "long", year: "numeric" })}
                    </h2>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarDate(
                            new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1)
                          )
                        }
                        aria-label="Previous month"
                        className="min-h-[34px] min-w-[34px] rounded-lg border border-[#D8C5B8] inline-flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarDate(
                            new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1)
                          )
                        }
                        aria-label="Next month"
                        className="min-h-[34px] min-w-[34px] rounded-lg border border-[#D8C5B8] inline-flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#59413F]">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <div key={d} className="py-1">{d}</div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((cell, idx) => (
                      <div
                        key={idx}
                        className="min-h-[82px] rounded-lg border border-[#F0E4DA] bg-[#FFFDFB] p-1.5 space-y-1"
                      >
                        {cell.day && (
                          <p className="text-[11px] font-semibold text-[#59413F]">{cell.day}</p>
                        )}
                        {cell.events.map((ev, eIdx) => (
                          <button
                            key={eIdx}
                            type="button"
                            onClick={() => void openDetail(ev.app)}
                            className={`w-full text-left rounded px-1.5 py-0.5 text-[10px] font-medium truncate cursor-pointer ${
                              ev.kind === "INTERVIEW"
                                ? "bg-purple-50 text-purple-900"
                                : ev.kind === "DEADLINE"
                                  ? "bg-red-50 text-red-900"
                                  : "bg-amber-50 text-amber-900"
                            }`}
                          >
                            {ev.label}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ANALYTICS VIEW */}
              {view === "ANALYTICS" && (
                <div className="space-y-4">
                  {apps.length < 2 ? (
                    <div className="rounded-xl border border-[#E6D6CE] bg-white p-8 text-center space-y-2">
                      <p className="font-heading text-base font-bold text-[#2B1B1B]">
                        Not enough data for analytics yet
                      </p>
                      <p className="text-xs text-[#59413F]">
                        Add at least 2 applications to view real conversion rates and status breakdowns.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-3">
                        <h3 className="font-heading text-sm font-bold text-[#2B1B1B]">
                          Conversion Metrics
                        </h3>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div className="rounded-lg bg-[#FAF6F2] p-3">
                            <p className="text-[#59413F]">Interview Rate</p>
                            <p className="font-heading text-xl font-bold text-[#2B1B1B] mt-1">
                              {Math.round(((stats.interviews + stats.offers) / Math.max(1, stats.total)) * 100)}%
                            </p>
                          </div>
                          <div className="rounded-lg bg-[#FAF6F2] p-3">
                            <p className="text-[#59413F]">Offer Rate</p>
                            <p className="font-heading text-xl font-bold text-[#2B1B1B] mt-1">
                              {Math.round((stats.offers / Math.max(1, stats.total)) * 100)}%
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E6D6CE] bg-white p-5 space-y-3">
                        <h3 className="font-heading text-sm font-bold text-[#2B1B1B]">
                          By Opportunity Type
                        </h3>
                        <div className="space-y-2 text-xs">
                          {Object.entries(TYPE_LABELS).map(([k, lbl]) => {
                            const count = apps.filter((a) => a.applicationType === k).length;
                            if (count === 0) return null;
                            return (
                              <div key={k} className="flex items-center justify-between">
                                <span className="text-[#59413F]">{lbl}</span>
                                <span className="font-bold text-[#2B1B1B]">{count}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Add / Edit Modal */}
        {formOpen && (
          <div role="dialog" aria-modal="true" aria-label="Application form" className="fixed inset-0 z-50 bg-[#2B1B1B]/50 flex items-center justify-center p-4">
            <form onSubmit={handleFormSubmit} className="bg-white rounded-2xl border border-[#E6D6CE] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden text-xs">
              <div className="px-6 py-4 border-b border-[#E6D6CE] flex items-center justify-between">
                <h2 className="font-heading text-base font-bold text-[#2B1B1B]">
                  {form.id ? "Edit Application" : "Add Application"}
                </h2>
                <button type="button" onClick={() => setFormOpen(false)} aria-label="Close"><X className="w-4 h-4" /></button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input label="Role / Program Title *" value={form.jobTitle} onChange={(v) => setForm({ ...form, jobTitle: v })} required />
                  <Input label="Company / Institution *" value={form.companyName} onChange={(v) => setForm({ ...form, companyName: v })} required />
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Opportunity Type</span>
                    <select value={form.applicationType} onChange={(e) => setForm({ ...form, applicationType: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3 bg-white">
                      {Object.entries(TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Status</span>
                    <select value={form.applicationStatus} onChange={(e) => setForm({ ...form, applicationStatus: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3 bg-white">
                      {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Priority</span>
                    <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3 bg-white">
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                      <option value="URGENT">Urgent</option>
                    </select>
                  </label>
                  <Input label="Location" value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
                  <Input label="Country" value={form.country} onChange={(v) => setForm({ ...form, country: v })} />
                  <Input label="Opportunity URL" type="url" value={form.jobUrl} onChange={(v) => setForm({ ...form, jobUrl: v })} />
                  <Input label="Applied Date" type="date" value={form.appliedDate} onChange={(v) => setForm({ ...form, appliedDate: v })} />
                  <Input label="Deadline" type="date" value={form.deadline} onChange={(v) => setForm({ ...form, deadline: v })} />
                  <Input label="Interview Date" type="date" value={form.interviewDate} onChange={(v) => setForm({ ...form, interviewDate: v })} />
                  <Input label="Next Follow-Up" type="date" value={form.followUpDate} onChange={(v) => setForm({ ...form, followUpDate: v })} />
                  <Input label="Salary / Scholarship" value={form.salary} onChange={(v) => setForm({ ...form, salary: v })} />
                  <Input label="Contact Name" value={form.contactName} onChange={(v) => setForm({ ...form, contactName: v })} />
                  <Input label="Contact Email" type="email" value={form.contactEmail} onChange={(v) => setForm({ ...form, contactEmail: v })} />
                  <Input label="Source" value={form.source} onChange={(v) => setForm({ ...form, source: v })} placeholder="e.g. LinkedIn, University Portal" />
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Linked Resume</span>
                    <select value={form.resumeId} onChange={(e) => setForm({ ...form, resumeId: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3 bg-white">
                      <option value="">None</option>
                      {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#2B1B1B]">Linked SOP</span>
                    <select value={form.sopId} onChange={(e) => setForm({ ...form, sopId: e.target.value })} className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3 bg-white">
                      <option value="">None</option>
                      {sops.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                    </select>
                  </label>
                </div>
                <label className="space-y-1 block">
                  <span className="font-semibold text-[#2B1B1B]">Notes &amp; Requirements</span>
                  <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-xl border border-[#D8C5B8] p-3" />
                </label>
              </div>
              <div className="px-6 py-4 border-t border-[#E6D6CE] flex justify-end gap-2">
                <button type="button" onClick={() => setFormOpen(false)} className="min-h-[38px] px-4 rounded-xl border border-[#D8C5B8] font-semibold">Cancel</button>
                <button type="submit" disabled={savingForm} className="min-h-[38px] px-5 rounded-xl bg-[#7A0F1F] text-white font-semibold inline-flex items-center gap-1.5">
                  {savingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Application
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Detail Workspace Drawer */}
        {selectedApp && (
          <div role="dialog" aria-modal="true" aria-label={selectedApp.jobTitle} className="fixed inset-0 z-50 bg-[#2B1B1B]/45 flex justify-end" onClick={() => setSelectedApp(null)}>
            <aside onClick={(e) => e.stopPropagation()} className="w-full max-w-xl bg-white h-full overflow-y-auto p-6 space-y-6 border-l border-[#E6D6CE] text-xs">
              <div className="flex items-start justify-between gap-3 border-b border-[#F0E4DA] pb-4">
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#2B1B1B]">{selectedApp.jobTitle}</h2>
                  <p className="text-sm text-[#59413F]">{selectedApp.companyName}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => openEditModal(selectedApp)} className="px-3 py-1.5 rounded-lg border border-[#D8C5B8] font-semibold cursor-pointer">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget(selectedApp)} className="p-1.5 rounded-lg border border-[#D8C5B8] text-red-700 cursor-pointer" aria-label="Delete application"><Trash2 className="w-4 h-4" /></button>
                  <button type="button" onClick={() => setSelectedApp(null)} className="p-1.5 rounded-lg" aria-label="Close"><X className="w-4 h-4" /></button>
                </div>
              </div>

              {/* Overview & Quick Status */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6D6CE] bg-[#FAF6F2] p-4">
                <div>
                  <span className="text-[#59413F] block mb-1">Status</span>
                  <select value={normalizeApplicationStatus(selectedApp.applicationStatus)} onChange={(e) => void handleStatusChange(selectedApp.id, e.target.value)} className="w-full rounded-lg border border-[#D8C5B8] bg-white px-2 py-1.5 font-semibold">
                    {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                  <span className="text-[#59413F] block mb-1">Deadline</span>
                  <p className="font-semibold text-[#2B1B1B] py-1.5">{selectedApp.deadline ? new Date(selectedApp.deadline).toLocaleDateString() : "Not set"}</p>
                </div>
                {selectedApp.jobUrl && (
                  <a href={selectedApp.jobUrl} target="_blank" rel="noopener noreferrer" className="col-span-2 inline-flex items-center gap-1 font-semibold text-[#7A0F1F] hover:underline">
                    Open Opportunity Link <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              {/* Linked Documents */}
              {(selectedApp.resumeId || selectedApp.sopId) && (
                <div className="space-y-2">
                  <p className="font-bold text-[#2B1B1B]">Linked Documents</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedApp.sopId && (
                      <Link href={`/dashboard/sop-builder/${encodeURIComponent(selectedApp.sopId)}`} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8C5B8] px-3 py-1.5 font-semibold text-[#7A0F1F]">
                        <FileText className="w-3.5 h-3.5" /> Open Linked SOP
                      </Link>
                    )}
                    {selectedApp.resumeId && (
                      <Link href={`/resume/studio`} className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8C5B8] px-3 py-1.5 font-semibold text-[#2B1B1B]">
                        <FileText className="w-3.5 h-3.5" /> Open Resume Studio
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Tasks */}
              <div className="space-y-2.5">
                <p className="font-bold text-[#2B1B1B]">Tasks</p>
                <form onSubmit={handleAddTask} className="flex gap-2">
                  <input value={newTaskTitle} onChange={(e) => setNewTaskTitle(e.target.value)} placeholder="Add task..." className="flex-1 rounded-lg border border-[#D8C5B8] px-2.5 py-1.5" />
                  <input type="date" value={newTaskDue} onChange={(e) => setNewTaskDue(e.target.value)} className="rounded-lg border border-[#D8C5B8] px-2 py-1.5" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#7A0F1F] text-white font-semibold cursor-pointer">Add</button>
                </form>
                <div className="space-y-1.5">
                  {tasks.map((t) => (
                    <button key={t.id} type="button" onClick={() => void handleToggleTask(t)} className="w-full text-left flex items-center gap-2 rounded-lg border border-[#E6D6CE] p-2 cursor-pointer">
                      <span className={`w-4 h-4 rounded border inline-flex items-center justify-center ${t.completed ? "bg-emerald-600 border-emerald-600 text-white" : "border-[#D8C5B8]"}`}>
                        {t.completed && <Check className="w-3 h-3" />}
                      </span>
                      <span className={t.completed ? "line-through text-[#765F5D]" : "text-[#2B1B1B]"}>{t.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Reminders */}
              <div className="space-y-2.5">
                <p className="font-bold text-[#2B1B1B] inline-flex items-center gap-1.5"><Bell className="w-3.5 h-3.5 text-[#7A0F1F]" /> Reminders</p>
                <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input value={newRemTitle} onChange={(e) => setNewRemTitle(e.target.value)} placeholder="Reminder title" className="rounded-lg border border-[#D8C5B8] px-2.5 py-1.5" />
                  <input type="datetime-local" value={newRemAt} onChange={(e) => setNewRemAt(e.target.value)} className="rounded-lg border border-[#D8C5B8] px-2 py-1.5" />
                  <div className="flex gap-1.5">
                    <select value={newRemType} onChange={(e) => setNewRemType(e.target.value)} className="rounded-lg border border-[#D8C5B8] px-2 py-1.5 bg-white">
                      <option value="DEADLINE">Deadline</option>
                      <option value="INTERVIEW">Interview</option>
                      <option value="FOLLOW_UP">Follow-up</option>
                      <option value="ASSESSMENT">Assessment</option>
                    </select>
                    <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#7A0F1F] text-white font-semibold cursor-pointer">Set</button>
                  </div>
                </form>
                <div className="space-y-1">
                  {reminders.map((r) => (
                    <div key={r.id} className="rounded-lg border border-[#E6D6CE] p-2 flex justify-between">
                      <span className="font-medium">{r.title}</span>
                      <span className="text-[#59413F]">{new Date(r.remindAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Activity Timeline & Notes */}
              <div className="space-y-2.5">
                <p className="font-bold text-[#2B1B1B]">Timeline &amp; Notes</p>
                <form onSubmit={handleAddActivity} className="flex gap-2">
                  <input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Add interview or recruiter note..." className="flex-1 rounded-lg border border-[#D8C5B8] px-2.5 py-1.5" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg border border-[#7A0F1F] text-[#7A0F1F] font-semibold cursor-pointer">Log</button>
                </form>
                {detailLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#7A0F1F]" />
                ) : (
                  <div className="space-y-2 border-l-2 border-[#E6D6CE] pl-3">
                    {activities.map((act) => (
                      <div key={act.id} className="space-y-0.5">
                        <p className="font-semibold text-[#2B1B1B]">{act.title}</p>
                        {act.detail && <p className="text-[#59413F]">{act.detail}</p>}
                        <p className="text-[10px] text-[#765F5D]">{new Date(act.createdAt).toLocaleString()}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* Delete Confirm */}
        {deleteTarget && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-[#2B1B1B]/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E6D6CE] w-full max-w-sm p-6 space-y-4">
              <h2 className="font-heading text-base font-bold text-[#2B1B1B]">Delete Application?</h2>
              <p className="text-xs text-[#59413F]">
                Remove <strong>{deleteTarget.jobTitle}</strong> at <strong>{deleteTarget.companyName}</strong>?
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDeleteTarget(null)} className="px-4 py-2 rounded-xl border border-[#D8C5B8] text-xs font-semibold">Cancel</button>
                <button type="button" onClick={() => void handleDeleteConfirm()} className="px-4 py-2 rounded-xl bg-red-700 text-white text-xs font-semibold">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <label className="space-y-1 block">
      <span className="font-semibold text-[#2B1B1B]">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full min-h-[38px] rounded-xl border border-[#D8C5B8] px-3 text-xs text-[#2B1B1B]"
      />
    </label>
  );
}

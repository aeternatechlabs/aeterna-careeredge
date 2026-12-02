-- Safe, idempotent migration for SOP Builder, Application Tracker, Role Fit Explorer, and Sprints cleanup

-- 1. Extend sop_documents
ALTER TABLE "sop_documents"
  ADD COLUMN IF NOT EXISTS "country" TEXT,
  ADD COLUMN IF NOT EXISTS "degreeLevel" TEXT,
  ADD COLUMN IF NOT EXISTS "fieldOfStudy" TEXT,
  ADD COLUMN IF NOT EXISTS "intake" TEXT,
  ADD COLUMN IF NOT EXISTS "wordLimit" INTEGER DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS "deadline" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "sopType" TEXT NOT NULL DEFAULT 'MASTERS',
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN IF NOT EXISTS "intakeDataJson" TEXT,
  ADD COLUMN IF NOT EXISTS "sectionsJson" TEXT;

-- 2. Create sop_versions
CREATE TABLE IF NOT EXISTS "sop_versions" (
  "id" TEXT NOT NULL,
  "sopId" TEXT NOT NULL,
  "versionNumber" INTEGER NOT NULL DEFAULT 1,
  "content" TEXT NOT NULL,
  "wordCount" INTEGER NOT NULL DEFAULT 0,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "sop_versions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "sop_versions_sopId_fkey" FOREIGN KEY ("sopId") REFERENCES "sop_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "sop_versions_sopId_idx" ON "sop_versions"("sopId");

-- 3. Extend job_applications
ALTER TABLE "job_applications"
  ADD COLUMN IF NOT EXISTS "applicationType" TEXT NOT NULL DEFAULT 'FULL_TIME',
  ADD COLUMN IF NOT EXISTS "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
  ADD COLUMN IF NOT EXISTS "country" TEXT,
  ADD COLUMN IF NOT EXISTS "workMode" TEXT,
  ADD COLUMN IF NOT EXISTS "source" TEXT,
  ADD COLUMN IF NOT EXISTS "deadline" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "interviewDate" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "contactName" TEXT,
  ADD COLUMN IF NOT EXISTS "contactEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "contactPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "requirements" TEXT,
  ADD COLUMN IF NOT EXISTS "resumeId" TEXT,
  ADD COLUMN IF NOT EXISTS "sopId" TEXT,
  ADD COLUMN IF NOT EXISTS "coverLetterNote" TEXT;

CREATE INDEX IF NOT EXISTS "job_applications_applicationStatus_idx" ON "job_applications"("applicationStatus");
CREATE INDEX IF NOT EXISTS "job_applications_deadline_idx" ON "job_applications"("deadline");

-- 4. Create application_activities, application_tasks, application_reminders
CREATE TABLE IF NOT EXISTS "application_activities" (
  "id" TEXT NOT NULL,
  "applicationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "activityType" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "detail" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_activities_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_activities_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "application_activities_applicationId_idx" ON "application_activities"("applicationId");
CREATE INDEX IF NOT EXISTS "application_activities_userId_idx" ON "application_activities"("userId");

CREATE TABLE IF NOT EXISTS "application_tasks" (
  "id" TEXT NOT NULL,
  "applicationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "dueDate" TIMESTAMP(3),
  "completed" BOOLEAN NOT NULL DEFAULT false,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_tasks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_tasks_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "application_tasks_applicationId_idx" ON "application_tasks"("applicationId");
CREATE INDEX IF NOT EXISTS "application_tasks_userId_idx" ON "application_tasks"("userId");

CREATE TABLE IF NOT EXISTS "application_reminders" (
  "id" TEXT NOT NULL,
  "applicationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "reminderType" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "remindAt" TIMESTAMP(3) NOT NULL,
  "dismissed" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_reminders_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "application_reminders_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "job_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "application_reminders_applicationId_idx" ON "application_reminders"("applicationId");
CREATE INDEX IF NOT EXISTS "application_reminders_userId_idx" ON "application_reminders"("userId");
CREATE INDEX IF NOT EXISTS "application_reminders_remindAt_idx" ON "application_reminders"("remindAt");

-- 5. Create user_saved_roles
CREATE TABLE IF NOT EXISTS "user_saved_roles" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "roleSlug" TEXT NOT NULL,
  "roleTitle" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "fitScore" INTEGER,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_saved_roles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_saved_roles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "user_saved_roles_userId_roleSlug_key" ON "user_saved_roles"("userId", "roleSlug");
CREATE INDEX IF NOT EXISTS "user_saved_roles_userId_idx" ON "user_saved_roles"("userId");

-- 6. Drop obsolete sprint tables (safe cleanup)
DROP TABLE IF EXISTS "sprint_tasks";
DROP TABLE IF EXISTS "sprint_plans";

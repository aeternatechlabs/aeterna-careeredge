-- Additive migration: add stable topicKey to roadmap_topics for curated topic-resource linking
ALTER TABLE "roadmap_topics" ADD COLUMN IF NOT EXISTS "topicKey" TEXT;
CREATE INDEX IF NOT EXISTS "roadmap_topics_topicKey_idx" ON "roadmap_topics"("topicKey");

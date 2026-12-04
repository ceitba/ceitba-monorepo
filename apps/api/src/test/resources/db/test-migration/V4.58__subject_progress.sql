-- =============================================================================
-- V4.58__subject_progress.sql (test mirror of V70)
--
-- A student's progress in Carrera (apps/api/docs/SUBJECT-PROGRESS.md), one row per student and subject.
-- The student marks a subject as in progress, final pending or passed. Available and blocked are computed, never stored.
-- year and period hold the term the student took the subject in. They stay NULL when the student doesn't say, except for an in-progress row, which always has one so Carrera can ask about it when the term ends.
-- subject_id has no foreign key because plan entries do not reference public.subject either, so a plan subject may be missing from it
-- =============================================================================

CREATE TABLE "public"."subject_progress" (
    "user_id"    UUID        NOT NULL,
    "subject_id" VARCHAR(32) NOT NULL,
    "status"     VARCHAR(16) NOT NULL,
    "year"       SMALLINT,
    "period"     SMALLINT,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "subject_progress_pkey" PRIMARY KEY ("user_id", "subject_id"),
    CONSTRAINT "subject_progress_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "public"."user" ("id") ON DELETE CASCADE,
    CONSTRAINT "subject_progress_status_check" CHECK ("status" IN ('IN_PROGRESS', 'FINAL_PENDING', 'PASSED')),
    CONSTRAINT "subject_progress_period_check" CHECK ("period" IN (1, 2)),
    CONSTRAINT "subject_progress_term_check" CHECK (("year" IS NULL) = ("period" IS NULL)),
    CONSTRAINT "subject_progress_in_progress_term_check" CHECK ("status" <> 'IN_PROGRESS' OR "year" IS NOT NULL)
);

CREATE INDEX "plan_entry_subject_id_idx" ON "public"."plan_entry" ("subject_id");

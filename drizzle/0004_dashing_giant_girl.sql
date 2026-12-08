CREATE TYPE "public"."chat_rate_bucket" AS ENUM('minute', 'day');--> statement-breakpoint
CREATE TYPE "public"."chat_rate_scope" AS ENUM('ip', 'global');--> statement-breakpoint
CREATE TABLE "chat_rate_limit" (
	"scope" "chat_rate_scope" NOT NULL,
	"subject" varchar(64) NOT NULL,
	"bucket" "chat_rate_bucket" NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_rate_limit_scope_subject_bucket_window_start_pk" PRIMARY KEY("scope","subject","bucket","window_start"),
	CONSTRAINT "chat_rate_limit_count_non_negative" CHECK ("chat_rate_limit"."count" >= 0)
);
--> statement-breakpoint
CREATE INDEX "chat_rate_limit_window_start_idx" ON "chat_rate_limit" USING btree ("window_start");
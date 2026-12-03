CREATE TYPE "public"."employment_type" AS ENUM('full_time', 'part_time', 'contract', 'internship', 'freelance');--> statement-breakpoint
CREATE TYPE "public"."skill_category" AS ENUM('language', 'frontend', 'backend', 'database', 'devops', 'cloud', 'tools', 'other');--> statement-breakpoint
CREATE TYPE "public"."station" AS ENUM('about', 'experience', 'education', 'projects', 'skills', 'contact');--> statement-breakpoint
CREATE TABLE "achievement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(200) NOT NULL,
	"description" text,
	"date" date,
	"url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "certification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(200) NOT NULL,
	"issuer" varchar(150) NOT NULL,
	"issue_date" date,
	"expiry_date" date,
	"credential_id" varchar(150),
	"credential_url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"institution" varchar(200) NOT NULL,
	"degree" varchar(150) NOT NULL,
	"field_of_study" varchar(150),
	"location" varchar(120),
	"logo_url" text,
	"logo_key" text,
	"start_date" date NOT NULL,
	"end_date" date,
	"grade" varchar(50),
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "experience" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company" varchar(150) NOT NULL,
	"role" varchar(150) NOT NULL,
	"employment_type" "employment_type" DEFAULT 'full_time' NOT NULL,
	"location" varchar(120),
	"is_remote" boolean DEFAULT false NOT NULL,
	"company_url" text,
	"logo_url" text,
	"logo_key" text,
	"start_date" date NOT NULL,
	"end_date" date,
	"description" text,
	"highlights" text[] DEFAULT '{}'::text[] NOT NULL,
	"tech_stack" text[] DEFAULT '{}'::text[] NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guide_script" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"station" "station" NOT NULL,
	"title" varchar(100) NOT NULL,
	"lines" text[] DEFAULT '{}'::text[] NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guide_script_station_unique" UNIQUE("station")
);
--> statement-breakpoint
CREATE TABLE "profile" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"full_name" varchar(120) NOT NULL,
	"headline" varchar(200) NOT NULL,
	"bio" text NOT NULL,
	"location" varchar(120),
	"email" varchar(200) NOT NULL,
	"phone" varchar(40),
	"avatar_url" text,
	"avatar_key" text,
	"resume_url" text,
	"resume_key" text,
	"socials" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"available_for_work" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profile_singleton" CHECK ("profile"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE "project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(150) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"summary" varchar(300) NOT NULL,
	"description" text,
	"cover_url" text,
	"cover_key" text,
	"gallery" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tech_stack" text[] DEFAULT '{}'::text[] NOT NULL,
	"repo_url" text,
	"live_url" text,
	"featured" boolean DEFAULT false NOT NULL,
	"start_date" date,
	"end_date" date,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "skill" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"category" "skill_category" NOT NULL,
	"level" integer DEFAULT 3 NOT NULL,
	"icon_url" text,
	"icon_key" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skill_name_category_unique" UNIQUE("name","category"),
	CONSTRAINT "skill_level_range" CHECK ("skill"."level" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE INDEX "education_sort_order_idx" ON "education" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "experience_sort_order_idx" ON "experience" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "project_sort_order_idx" ON "project" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "project_featured_idx" ON "project" USING btree ("featured");
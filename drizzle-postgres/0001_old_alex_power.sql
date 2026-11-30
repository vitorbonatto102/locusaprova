CREATE TABLE "locus"."study_plan_activities" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"track_id" text NOT NULL,
	"activity_date" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"focus_id" text,
	"focus_label" text,
	"reason" text NOT NULL,
	"estimated_minutes" integer NOT NULL,
	"actual_minutes" integer,
	"source" text DEFAULT 'adaptive' NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"metadata_json" text DEFAULT '{}' NOT NULL,
	"note" text,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "locus"."study_plan_settings" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"track_id" text NOT NULL,
	"exam_date" text NOT NULL,
	"daily_minutes" integer NOT NULL,
	"available_weekdays_json" text DEFAULT '[1,2,3,4,5]' NOT NULL,
	"preparation_level" text DEFAULT 'starting' NOT NULL,
	"timezone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "locus"."study_plan_activities" ADD CONSTRAINT "study_plan_activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "locus"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locus"."study_plan_settings" ADD CONSTRAINT "study_plan_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "locus"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "study_plan_activities_user_track_date_idx" ON "locus"."study_plan_activities" USING btree ("user_id","track_id","activity_date");--> statement-breakpoint
CREATE INDEX "study_plan_activities_user_status_date_idx" ON "locus"."study_plan_activities" USING btree ("user_id","status","activity_date");--> statement-breakpoint
CREATE UNIQUE INDEX "study_plan_settings_user_track_idx" ON "locus"."study_plan_settings" USING btree ("user_id","track_id");--> statement-breakpoint
CREATE INDEX "study_plan_settings_user_updated_idx" ON "locus"."study_plan_settings" USING btree ("user_id","updated_at");
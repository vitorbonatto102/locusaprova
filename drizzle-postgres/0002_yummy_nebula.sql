CREATE TABLE "locus"."custom_flashcards" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"track_id" text NOT NULL,
	"discipline_id" text NOT NULL,
	"discipline_label" text NOT NULL,
	"topic_id" text NOT NULL,
	"topic_label" text NOT NULL,
	"subtopic" text,
	"card_type" text DEFAULT 'concept' NOT NULL,
	"front" text NOT NULL,
	"back" text NOT NULL,
	"legal_basis" text,
	"source_label" text,
	"source_url" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "locus"."flashcard_progress" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"card_id" text NOT NULL,
	"knowledge_key" text NOT NULL,
	"last_track_id" text NOT NULL,
	"state" text DEFAULT 'new' NOT NULL,
	"stability_days" double precision DEFAULT 0 NOT NULL,
	"difficulty" double precision DEFAULT 5 NOT NULL,
	"streak" integer DEFAULT 0 NOT NULL,
	"total_reviews" integer DEFAULT 0 NOT NULL,
	"lapses" integer DEFAULT 0 NOT NULL,
	"next_review_at" timestamp with time zone NOT NULL,
	"last_reviewed_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "locus"."flashcard_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"card_id" text NOT NULL,
	"track_id" text NOT NULL,
	"rating" text NOT NULL,
	"response_text" text,
	"evidence_weight" double precision NOT NULL,
	"scheduled_for_after" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "locus"."custom_flashcards" ADD CONSTRAINT "custom_flashcards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "locus"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locus"."flashcard_progress" ADD CONSTRAINT "flashcard_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "locus"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locus"."flashcard_reviews" ADD CONSTRAINT "flashcard_reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "locus"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "custom_flashcards_user_track_topic_idx" ON "locus"."custom_flashcards" USING btree ("user_id","track_id","topic_id","active");--> statement-breakpoint
CREATE UNIQUE INDEX "flashcard_progress_user_card_idx" ON "locus"."flashcard_progress" USING btree ("user_id","card_id");--> statement-breakpoint
CREATE INDEX "flashcard_progress_user_due_idx" ON "locus"."flashcard_progress" USING btree ("user_id","next_review_at");--> statement-breakpoint
CREATE INDEX "flashcard_reviews_user_track_created_idx" ON "locus"."flashcard_reviews" USING btree ("user_id","track_id","created_at");--> statement-breakpoint
CREATE INDEX "flashcard_reviews_user_card_created_idx" ON "locus"."flashcard_reviews" USING btree ("user_id","card_id","created_at");
CREATE TYPE "public"."health_event_type" AS ENUM('vacinação', 'vermifugação', 'tratamento', 'exame', 'consulta veterinária', 'outro');--> statement-breakpoint
CREATE TABLE "health_event" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"eventType" "health_event_type" NOT NULL,
	"product_name" text,
	"dose" text,
	"batch_number" text,
	"withdrawal_days" integer,
	"next_due_date" timestamp,
	"observation" text,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "health_event" ADD CONSTRAINT "health_event_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
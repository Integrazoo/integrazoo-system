CREATE TYPE "public"."protocol_audience" AS ENUM('todos', 'machos', 'fêmeas', 'bezerros', 'novilhas');--> statement-breakpoint
CREATE TYPE "public"."protocol_schedule" AS ENUM('intervalo', 'calendario');--> statement-breakpoint
CREATE TABLE "sanitary_protocol" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"event_type" "health_event_type" NOT NULL,
	"product_name" text,
	"audience" "protocol_audience" DEFAULT 'todos' NOT NULL,
	"min_age_months" integer,
	"max_age_months" integer,
	"schedule_type" "protocol_schedule" NOT NULL,
	"interval_days" integer,
	"schedule_months" integer[],
	"grace_days" integer DEFAULT 15 NOT NULL,
	"withdrawal_days" integer,
	"active" boolean DEFAULT true NOT NULL,
	"observation" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sanitary_protocol" ADD CONSTRAINT "sanitary_protocol_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sanitary_protocol_user_active_idx" ON "sanitary_protocol" USING btree ("user_id","active");--> statement-breakpoint
CREATE INDEX "sanitary_protocol_user_event_idx" ON "sanitary_protocol" USING btree ("user_id","event_type");
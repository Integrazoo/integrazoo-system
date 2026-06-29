CREATE TYPE "public"."movement_reason" AS ENUM('rotacao', 'manejo', 'sanitario', 'reproducao', 'entrada', 'outro');--> statement-breakpoint
CREATE TABLE "bovine_paddock_movement" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"reason" "movement_reason" DEFAULT 'rotacao' NOT NULL,
	"observation" text,
	"from_paddock_id" text,
	"to_paddock_id" text,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paddock" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"area_hectares" numeric(10, 2),
	"forage_type" text,
	"notes" text,
	"active" boolean DEFAULT true NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "current_paddock_id" text;--> statement-breakpoint
ALTER TABLE "bovine_paddock_movement" ADD CONSTRAINT "bovine_paddock_movement_from_paddock_id_paddock_id_fk" FOREIGN KEY ("from_paddock_id") REFERENCES "public"."paddock"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bovine_paddock_movement" ADD CONSTRAINT "bovine_paddock_movement_to_paddock_id_paddock_id_fk" FOREIGN KEY ("to_paddock_id") REFERENCES "public"."paddock"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bovine_paddock_movement" ADD CONSTRAINT "bovine_paddock_movement_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paddock" ADD CONSTRAINT "paddock_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bovine_paddock_movement_user_eartag_idx" ON "bovine_paddock_movement" USING btree ("bovine_user_id","bovine_ear_tag");--> statement-breakpoint
CREATE INDEX "bovine_paddock_movement_topaddock_date_idx" ON "bovine_paddock_movement" USING btree ("to_paddock_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "paddock_user_name_unique_idx" ON "paddock" USING btree ("user_id","name");--> statement-breakpoint
CREATE INDEX "paddock_user_active_idx" ON "paddock" USING btree ("user_id","active");--> statement-breakpoint
ALTER TABLE "bovine" ADD CONSTRAINT "bovine_current_paddock_id_paddock_id_fk" FOREIGN KEY ("current_paddock_id") REFERENCES "public"."paddock"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bovine_user_paddock_idx" ON "bovine" USING btree ("user_id","current_paddock_id");
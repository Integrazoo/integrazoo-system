ALTER TABLE "bovine" ADD COLUMN "acquisition_cost" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "acquisition_date" date;--> statement-breakpoint
ALTER TABLE "disposal" ADD COLUMN "sale_price" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "disposal" ADD COLUMN "buyer" text;--> statement-breakpoint
ALTER TABLE "disposal" ADD COLUMN "sale_weight_kg" integer;--> statement-breakpoint
ALTER TABLE "health_event" ADD COLUMN "cost" numeric(12, 2);
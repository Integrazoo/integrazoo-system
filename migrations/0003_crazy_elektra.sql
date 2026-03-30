CREATE TYPE "public"."disposal_reason" AS ENUM('venda', 'finalizado', 'morte');--> statement-breakpoint
CREATE TYPE "public"."event_type" AS ENUM('inseminação', 'monta', 'diagnóstico de gestação', 'parto');--> statement-breakpoint
CREATE TYPE "public"."reproduction" AS ENUM('monta', 'inseminação artificial');--> statement-breakpoint
CREATE TYPE "public"."reproductive_result" AS ENUM('positiva', 'negativa', 'normal', 'cesarea', 'inconclusiva', 'na');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('USER', 'ADMIN');--> statement-breakpoint
ALTER TYPE "public"."bovine_status" ADD VALUE 'morto';--> statement-breakpoint
CREATE TABLE "disposal" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"observation" text,
	"reason" "disposal_reason" NOT NULL,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reproductive_event" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"eventType" "event_type" NOT NULL,
	"result" "reproductive_result",
	"bull_ear_tag" text,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"observation" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "weighing" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"weight_kg" integer NOT NULL,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
/* 
    Unfortunately in current drizzle-kit version we can't automatically get name for primary key.
    We are working on making it available!

    Meanwhile you can:
        1. Check pk name in your database, by running
            SELECT constraint_name FROM information_schema.table_constraints
            WHERE table_schema = 'public'
                AND table_name = 'bovine'
                AND constraint_type = 'PRIMARY KEY';
        2. Uncomment code below and paste pk name manually
        
    Hope to release this update as soon as possible
*/

-- ALTER TABLE "bovine" DROP CONSTRAINT "<constraint_name>";--> statement-breakpoint
ALTER TABLE "bovine" ADD CONSTRAINT "bovine_ear_tag_user_id_pk" PRIMARY KEY("ear_tag","user_id");--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "mark" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "reproduction" "reproduction";--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "observation" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "weightInBirthKG" integer;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "father_ear_tag" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "father_name" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "father_breed" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "mother_ear_tag" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "mother_name" text;--> statement-breakpoint
ALTER TABLE "bovine" ADD COLUMN "mother_breed" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "role" "user_role" DEFAULT 'USER' NOT NULL;--> statement-breakpoint
ALTER TABLE "disposal" ADD CONSTRAINT "disposal_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reproductive_event" ADD CONSTRAINT "reproductive_event_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weighing" ADD CONSTRAINT "weighing_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
CREATE TYPE "public"."bovine_sex" AS ENUM('macho', 'fêmea');
CREATE TYPE "public"."bovine_status" AS ENUM('ativo', 'vendido', 'finalizado', 'morto');
CREATE TYPE "public"."disposal_reason" AS ENUM('venda', 'finalizado', 'morte');
CREATE TYPE "public"."event_type" AS ENUM('inseminação', 'monta', 'diagnóstico de gestação', 'parto');
CREATE TYPE "public"."health_event_type" AS ENUM('vacinação', 'vermifugação', 'tratamento', 'exame', 'consulta veterinária', 'outro');
CREATE TYPE "public"."movement_reason" AS ENUM('rotacao', 'manejo', 'sanitario', 'reproducao', 'entrada', 'outro');
CREATE TYPE "public"."protocol_audience" AS ENUM('todos', 'machos', 'fêmeas', 'bezerros', 'novilhas');
CREATE TYPE "public"."protocol_schedule" AS ENUM('intervalo', 'calendario');
CREATE TYPE "public"."reproduction" AS ENUM('monta', 'inseminação artificial');
CREATE TYPE "public"."reproductive_result" AS ENUM('positiva', 'negativa', 'normal', 'cesarea', 'inconclusiva', 'na');
CREATE TYPE "public"."user_role" AS ENUM('USER', 'ADMIN');
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp,
	"refresh_token_expires_at" timestamp,
	"scope" text,
	"password" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL
);

CREATE TABLE "batch_commit" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "bovine" (
	"ear_tag" text NOT NULL,
	"name" text,
	"sex" "bovine_sex" NOT NULL,
	"breed" text,
	"status" "bovine_status" DEFAULT 'ativo' NOT NULL,
	"mark" text,
	"reproduction" "reproduction",
	"observation" text,
	"date_of_birth" date,
	"weightInBirthKG" integer,
	"acquisition_cost" numeric(12, 2),
	"acquisition_date" date,
	"father_ear_tag" text,
	"father_name" text,
	"father_breed" text,
	"mother_ear_tag" text,
	"mother_name" text,
	"mother_breed" text,
	"user_id" text NOT NULL,
	"current_paddock_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bovine_ear_tag_user_id_pk" PRIMARY KEY("ear_tag","user_id")
);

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

CREATE TABLE "disposal" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"observation" text,
	"reason" "disposal_reason" NOT NULL,
	"sale_price" numeric(12, 2),
	"buyer" text,
	"sale_weight_kg" integer,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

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
	"cost" numeric(12, 2),
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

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

CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);

CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" "user_role" DEFAULT 'USER' NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);

CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "weighing" (
	"id" text PRIMARY KEY NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL,
	"weight_kg" integer NOT NULL,
	"bovine_ear_tag" text NOT NULL,
	"bovine_user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "batch_commit" ADD CONSTRAINT "batch_commit_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "bovine" ADD CONSTRAINT "bovine_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "bovine" ADD CONSTRAINT "bovine_current_paddock_id_paddock_id_fk" FOREIGN KEY ("current_paddock_id") REFERENCES "public"."paddock"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "bovine_paddock_movement" ADD CONSTRAINT "bovine_paddock_movement_from_paddock_id_paddock_id_fk" FOREIGN KEY ("from_paddock_id") REFERENCES "public"."paddock"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "bovine_paddock_movement" ADD CONSTRAINT "bovine_paddock_movement_to_paddock_id_paddock_id_fk" FOREIGN KEY ("to_paddock_id") REFERENCES "public"."paddock"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "bovine_paddock_movement" ADD CONSTRAINT "bovine_paddock_movement_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "disposal" ADD CONSTRAINT "disposal_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "health_event" ADD CONSTRAINT "health_event_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "paddock" ADD CONSTRAINT "paddock_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "reproductive_event" ADD CONSTRAINT "reproductive_event_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "sanitary_protocol" ADD CONSTRAINT "sanitary_protocol_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "weighing" ADD CONSTRAINT "weighing_bovine_ear_tag_bovine_user_id_bovine_ear_tag_user_id_fk" FOREIGN KEY ("bovine_ear_tag","bovine_user_id") REFERENCES "public"."bovine"("ear_tag","user_id") ON DELETE cascade ON UPDATE no action;
CREATE INDEX "bovine_user_status_idx" ON "bovine" USING btree ("user_id","status");
CREATE INDEX "bovine_user_sex_idx" ON "bovine" USING btree ("user_id","sex");
CREATE INDEX "bovine_user_paddock_idx" ON "bovine" USING btree ("user_id","current_paddock_id");
CREATE INDEX "bovine_paddock_movement_user_eartag_idx" ON "bovine_paddock_movement" USING btree ("bovine_user_id","bovine_ear_tag");
CREATE INDEX "bovine_paddock_movement_topaddock_date_idx" ON "bovine_paddock_movement" USING btree ("to_paddock_id","date");
CREATE INDEX "disposal_user_eartag_idx" ON "disposal" USING btree ("bovine_user_id","bovine_ear_tag");
CREATE INDEX "health_event_user_eartag_idx" ON "health_event" USING btree ("bovine_user_id","bovine_ear_tag");
CREATE INDEX "health_event_next_due_date_idx" ON "health_event" USING btree ("next_due_date");
CREATE UNIQUE INDEX "paddock_user_name_unique_idx" ON "paddock" USING btree ("user_id","name");
CREATE INDEX "paddock_user_active_idx" ON "paddock" USING btree ("user_id","active");
CREATE INDEX "reproductive_event_user_eartag_idx" ON "reproductive_event" USING btree ("bovine_user_id","bovine_ear_tag");
CREATE INDEX "sanitary_protocol_user_active_idx" ON "sanitary_protocol" USING btree ("user_id","active");
CREATE INDEX "sanitary_protocol_user_event_idx" ON "sanitary_protocol" USING btree ("user_id","event_type");
CREATE INDEX "weighing_user_eartag_idx" ON "weighing" USING btree ("bovine_user_id","bovine_ear_tag");
CREATE INDEX "weighing_user_date_idx" ON "weighing" USING btree ("bovine_user_id","date");

CREATE INDEX "bovine_user_status_idx" ON "bovine" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "bovine_user_sex_idx" ON "bovine" USING btree ("user_id","sex");--> statement-breakpoint
CREATE INDEX "disposal_user_eartag_idx" ON "disposal" USING btree ("bovine_user_id","bovine_ear_tag");--> statement-breakpoint
CREATE INDEX "health_event_user_eartag_idx" ON "health_event" USING btree ("bovine_user_id","bovine_ear_tag");--> statement-breakpoint
CREATE INDEX "health_event_next_due_date_idx" ON "health_event" USING btree ("next_due_date");--> statement-breakpoint
CREATE INDEX "reproductive_event_user_eartag_idx" ON "reproductive_event" USING btree ("bovine_user_id","bovine_ear_tag");--> statement-breakpoint
CREATE INDEX "weighing_user_eartag_idx" ON "weighing" USING btree ("bovine_user_id","bovine_ear_tag");--> statement-breakpoint
CREATE INDEX "weighing_user_date_idx" ON "weighing" USING btree ("bovine_user_id","date");
import z from 'zod';

export const timelineEventCategoryEnum = z.enum([
  'birth',
  'weighing',
  'reproductive',
  'health',
  'disposal',
]);

export const timelineEventSchema = z.object({
  id: z.string(),
  date: z.coerce.date(),
  category: timelineEventCategoryEnum,
  title: z.string(),
  description: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()),
});

export const timelineResponseSchema = z.object({
  data: z.array(timelineEventSchema),
});

export type TimelineEventCategory = z.infer<typeof timelineEventCategoryEnum>;
export type TimelineEvent = z.infer<typeof timelineEventSchema>;
export type TimelineResponse = z.infer<typeof timelineResponseSchema>;

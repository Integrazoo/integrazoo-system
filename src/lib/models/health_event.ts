import z from "zod";

export const healthEventTypeEnum = z.enum([
  'vacinação',
  'vermifugação',
  'tratamento',
  'exame',
  'consulta veterinária',
  'outro',
]);

export const healthEventZodSchema = z.object({
  id: z.string().optional(),
  date: z.coerce.date(),
  eventType: healthEventTypeEnum,
  productName: z.string().optional().nullable(),
  dose: z.string().optional().nullable(),
  batchNumber: z.string().optional().nullable(),
  withdrawalDays: z.coerce.number().int().nonnegative().optional().nullable(),
  nextDueDate: z.coerce.date().optional().nullable(),
  observation: z.string().optional().nullable(),
  bovineEarTag: z.string().min(1, 'Brinco do bovino é obrigatório'),
  bovineUserId: z.string().optional(),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

export const createHealthEventSchema = z.object({
  id: z.uuid().optional(),
  date: z.coerce.date().optional(),
  eventType: healthEventTypeEnum,
  productName: z.string().optional().nullable(),
  dose: z.string().optional().nullable(),
  batchNumber: z.string().optional().nullable(),
  withdrawalDays: z.coerce.number().int().nonnegative().optional().nullable(),
  nextDueDate: z.coerce.date().optional().nullable(),
  observation: z.string().optional().nullable(),
  bovineEarTag: z.string().min(1, 'Brinco do bovino é obrigatório'),
});

export type HealthEvent = z.infer<typeof healthEventZodSchema>;
export type CreateHealthEvent = z.infer<typeof createHealthEventSchema>;
export type HealthEventType = z.infer<typeof healthEventTypeEnum>;

import z from "zod";
import { healthEventTypeEnum } from "./health_event";

export const protocolAudienceEnum = z.enum([
  'todos',
  'machos',
  'fêmeas',
  'bezerros',
  'novilhas',
]);

export const protocolScheduleEnum = z.enum([
  'intervalo',
  'calendario',
]);

export type ProtocolAudience = z.infer<typeof protocolAudienceEnum>;
export type ProtocolSchedule = z.infer<typeof protocolScheduleEnum>;

// Months are 1–12 (Jan..Dez). Enforces interval XOR calendar per scheduleType.
function refineSchedule(
  data: { scheduleType: ProtocolSchedule; intervalDays?: number | null; scheduleMonths?: number[] | null },
  ctx: z.RefinementCtx,
) {
  if (data.scheduleType === 'intervalo') {
    if (data.intervalDays == null || data.intervalDays <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['intervalDays'],
        message: 'Intervalo em dias é obrigatório para protocolos por intervalo.',
      });
    }
    if (data.scheduleMonths != null && data.scheduleMonths.length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleMonths'],
        message: 'Meses não se aplicam a protocolos por intervalo.',
      });
    }
  } else if (data.scheduleType === 'calendario') {
    if (data.scheduleMonths == null || data.scheduleMonths.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scheduleMonths'],
        message: 'Selecione ao menos um mês para protocolos por calendário.',
      });
    }
    if (data.intervalDays != null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['intervalDays'],
        message: 'Intervalo em dias não se aplica a protocolos por calendário.',
      });
    }
  }
}

// ── API schema (dates/ints coerced; transport-friendly) ─────────────────────
export const sanitaryProtocolZodSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1, 'Nome é obrigatório'),
    eventType: healthEventTypeEnum,
    productName: z.string().optional().nullable(),
    audience: protocolAudienceEnum.default('todos'),
    minAgeMonths: z.coerce.number().int().nonnegative().optional().nullable(),
    maxAgeMonths: z.coerce.number().int().nonnegative().optional().nullable(),
    scheduleType: protocolScheduleEnum,
    intervalDays: z.coerce.number().int().positive().optional().nullable(),
    scheduleMonths: z
      .array(z.coerce.number().int().min(1).max(12))
      .optional()
      .nullable(),
    graceDays: z.coerce.number().int().nonnegative().default(15),
    withdrawalDays: z.coerce.number().int().nonnegative().optional().nullable(),
    active: z.coerce.boolean().default(true),
    observation: z.string().optional().nullable(),
    createdAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
  })
  .superRefine(refineSchedule);

// Create schema — what a POST body must carry (server stamps userId).
export const createSanitaryProtocolSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().min(1, 'Nome é obrigatório'),
    eventType: healthEventTypeEnum,
    productName: z.string().optional().nullable(),
    audience: protocolAudienceEnum.default('todos'),
    minAgeMonths: z.coerce.number().int().nonnegative().optional().nullable(),
    maxAgeMonths: z.coerce.number().int().nonnegative().optional().nullable(),
    scheduleType: protocolScheduleEnum,
    intervalDays: z.coerce.number().int().positive().optional().nullable(),
    scheduleMonths: z
      .array(z.coerce.number().int().min(1).max(12))
      .optional()
      .nullable(),
    graceDays: z.coerce.number().int().nonnegative().default(15),
    withdrawalDays: z.coerce.number().int().nonnegative().optional().nullable(),
    active: z.coerce.boolean().default(true),
    observation: z.string().optional().nullable(),
  })
  .superRefine(refineSchedule);

// ── RHF form schema (native types) ───────────────────────────────────────────
export const sanitaryProtocolFormSchema = z
  .object({
    name: z.string().min(1, 'Nome é obrigatório'),
    eventType: healthEventTypeEnum,
    productName: z.string().optional().nullable(),
    audience: protocolAudienceEnum,
    minAgeMonths: z.number().int().nonnegative().optional().nullable(),
    maxAgeMonths: z.number().int().nonnegative().optional().nullable(),
    scheduleType: protocolScheduleEnum,
    intervalDays: z.number().int().positive().optional().nullable(),
    scheduleMonths: z.array(z.number().int().min(1).max(12)).optional().nullable(),
    graceDays: z.number().int().nonnegative(),
    withdrawalDays: z.number().int().nonnegative().optional().nullable(),
    active: z.boolean(),
    observation: z.string().optional().nullable(),
  })
  .superRefine(refineSchedule);

export type SanitaryProtocol = z.infer<typeof sanitaryProtocolZodSchema>;
export type CreateSanitaryProtocol = z.infer<typeof createSanitaryProtocolSchema>;
export type SanitaryProtocolForm = z.infer<typeof sanitaryProtocolFormSchema>;

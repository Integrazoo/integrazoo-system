import z from "zod";

export const eventTypeEnum = z.enum(['inseminação', 'monta', 'diagnóstico de gestação', 'parto']);
export const resultEnum = z.enum(['positiva', 'negativa', 'normal', 'cesarea', 'inconclusiva', 'na']);

// Which `result` values are meaningful for a given `eventType`.
//   diagnóstico de gestação → positiva | negativa | inconclusiva
//   parto                   → normal | cesarea
//   inseminação | monta     → result is optional/not applicable (kept permissive)
const RESULTS_BY_EVENT_TYPE: Record<
  z.infer<typeof eventTypeEnum>,
  readonly z.infer<typeof resultEnum>[] | null
> = {
  'diagnóstico de gestação': ['positiva', 'negativa', 'inconclusiva'],
  parto: ['normal', 'cesarea'],
  inseminação: null,
  monta: null,
};

// Reject only clearly-invalid (eventType, result) combinations: when a result is
// supplied for an event type that constrains it, it must be in the allowed set.
// `na` is always tolerated, and inseminação/monta impose no constraint.
function refineResultByEventType(
  data: { eventType: z.infer<typeof eventTypeEnum>; result?: z.infer<typeof resultEnum> },
  ctx: z.RefinementCtx,
) {
  if (data.result == null || data.result === 'na') return;
  const allowed = RESULTS_BY_EVENT_TYPE[data.eventType];
  if (allowed && !allowed.includes(data.result)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['result'],
      message: `Resultado inválido para "${data.eventType}". Valores aceitos: ${allowed.join(', ')}.`,
    });
  }
}

export const reproductiveEventZodSchema = z.object({
  id: z.string().optional(),
  date: z.coerce.date(),
  eventType: eventTypeEnum,
  result: resultEnum.optional(),
  observation: z.string().optional(),
  bullEarTag: z.string().optional(),
  bovineEarTag: z.string().min(1, 'Brinco do bovino é obrigatório'),
  bovineUserId: z.string().optional(),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
}).superRefine(refineResultByEventType);

export const createReproductiveEventSchema = z.object({
  id: z.uuid().optional(),
  date: z.coerce.date().optional(),
  eventType: eventTypeEnum,
  result: resultEnum.optional(),
  observation: z.string().optional(),
  bullEarTag: z.string().optional(),
  bovineEarTag: z.string().min(1, 'Brinco do bovino é obrigatório'),
}).superRefine(refineResultByEventType);

export type ReproductiveEvent = z.infer<typeof reproductiveEventZodSchema>;
export type CreateReproductiveEvent = z.infer<typeof createReproductiveEventSchema>;

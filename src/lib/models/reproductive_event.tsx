import z from "zod";

export const eventTypeEnum = z.enum(['inseminação', 'monta', 'diagnóstico de gestação', 'parto']);
export const resultEnum = z.enum(['positiva', 'negativa', 'normal', 'cesarea', 'inconclusiva', 'na']);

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
});

export const createReproductiveEventSchema = z.object({
  id: z.uuid().optional(),
  date: z.coerce.date().optional(),
  eventType: eventTypeEnum,
  result: resultEnum.optional(),
  observation: z.string().optional(),
  bullEarTag: z.string().optional(),
  bovineEarTag: z.string().min(1, 'Brinco do bovino é obrigatório'),
});

export type ReproductiveEvent = z.infer<typeof reproductiveEventZodSchema>;
export type CreateReproductiveEvent = z.infer<typeof createReproductiveEventSchema>;

import z from "zod";

export const weighingZodSchema = z.object({
    id: z.uuid().optional(),

    date: z.coerce.date({
        error: "A data da pesagem é obrigatória.",
    }),

    weightKG: z.coerce.number<Number>({
        error: "O peso deve ser um número.",
    })
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .max(2000, { message: "O peso deve ser no máximo 2000 kg." }),

    bovineEarTag: z.string({
        error: "A identificação (brinco) do bovino é obrigatória.",
    }).min(1, "A identificação (brinco) do bovino é obrigatória."),

    bovineUserId: z.string().optional(),

    createdAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
});

export const paginatedWeighingResponseSchema = z.object({
    data: z.array(weighingZodSchema),
    pagination: z.object({
        currentPage: z.number(),
        totalPages: z.number(),
        totalItems: z.number(),
    })
});

export const weighingZodSchemaArray = z.array(weighingZodSchema);

export type Weighing = z.infer<typeof weighingZodSchema>;
export type PaginatedWeighingResponseSchema = z.infer<typeof paginatedWeighingResponseSchema>

// ---------------------------------------------------------------------------
// Batch / chute-day session schemas
// ---------------------------------------------------------------------------
// A single batch session carries many per-animal entries collected in one pass
// down the chute. Each entry is a discriminated union on `type` so Phase 2 can
// add 'health' (and beyond) without reworking the envelope. Phase 1 ships only
// the 'weighing' member.
//
// Two-schema convention (same as the rest of src/lib/models):
//   *ZodSchema  -> API validation; date fields are string -> Date.
//   *FormSchema -> React Hook Form; date fields are native Date.

const MAX_BATCH_ENTRIES = 500;

// ---- API (string -> Date) ----
export const batchWeighingEntryZodSchema = z.object({
    type: z.literal("weighing"),
    clientRef: z.string({
        error: "Cada entrada precisa de uma referência (clientRef).",
    }).min(1, "Cada entrada precisa de uma referência (clientRef)."),
    bovineEarTag: z.string({
        error: "A identificação (brinco) do bovino é obrigatória.",
    }).min(1, "A identificação (brinco) do bovino é obrigatória."),
    weightKG: z.coerce.number<Number>({
        error: "O peso deve ser um número.",
    })
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .max(2000, { message: "O peso deve ser no máximo 2000 kg." }),
    date: z.coerce.date({
        error: "A data da pesagem é inválida.",
    }).optional(),
});

// Discriminated union on `type` — Phase 2 adds more members here only.
export const batchSessaoEntryZodSchema = z.discriminatedUnion("type", [
    batchWeighingEntryZodSchema,
]);

export const batchSessaoZodSchema = z.object({
    idempotencyKey: z.string({
        error: "A chave de idempotência é obrigatória.",
    }).min(1, "A chave de idempotência é obrigatória."),
    entries: z.array(batchSessaoEntryZodSchema)
        .min(1, "A sessão não contém nenhuma entrada.")
        .max(MAX_BATCH_ENTRIES, `A sessão excede o limite de ${MAX_BATCH_ENTRIES} entradas.`),
});

// ---- React Hook Form (native Date) ----
export const batchWeighingEntryFormSchema = z.object({
    type: z.literal("weighing"),
    clientRef: z.string().min(1, "Cada entrada precisa de uma referência (clientRef)."),
    bovineEarTag: z.string().min(1, "A identificação (brinco) do bovino é obrigatória."),
    weightKG: z.coerce.number<Number>()
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .max(2000, { message: "O peso deve ser no máximo 2000 kg." }),
    date: z.date().optional(),
});

export const batchSessaoEntryFormSchema = z.discriminatedUnion("type", [
    batchWeighingEntryFormSchema,
]);

export const batchSessaoFormSchema = z.object({
    idempotencyKey: z.string().min(1, "A chave de idempotência é obrigatória."),
    entries: z.array(batchSessaoEntryFormSchema)
        .min(1, "A sessão não contém nenhuma entrada.")
        .max(MAX_BATCH_ENTRIES, `A sessão excede o limite de ${MAX_BATCH_ENTRIES} entradas.`),
});

export const MAX_BATCH_SESSAO_ENTRIES = MAX_BATCH_ENTRIES;

export type BatchSessaoEntry = z.infer<typeof batchSessaoEntryZodSchema>;
export type BatchSessao = z.infer<typeof batchSessaoZodSchema>;
export type BatchSessaoForm = z.infer<typeof batchSessaoFormSchema>;



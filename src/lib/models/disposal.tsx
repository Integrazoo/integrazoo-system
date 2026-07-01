import z from "zod";


export const disposalReasonEnum = z.enum(['venda', 'finalizado', 'morte']);

export const disposalZodSchema = z.object({
    id: z.string().optional(),
    date: z.coerce.date(),
    reason: disposalReasonEnum.nonoptional({error: "A razão é obrigatória"}),
    observation: z.string().optional(),
    // ── Financial (Phase 1: prices) ──────────────────────────────
    salePrice: z.coerce.number({ error: "O preço deve ser um número." })
        .nonnegative({ message: "O preço não pode ser negativo." })
        .optional()
        .nullable(),
    buyer: z.string().optional().nullable(),
    saleWeightKg: z.coerce.number({ error: "O peso deve ser um número." })
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .max(5000, { message: "O peso deve ser no máximo 5000 kg." })
        .optional()
        .nullable(),
    bovineEarTag: z.string({ error: "O brinco do animal é obrigatório." })
        .min(1, "O brinco do animal é obrigatório."),
    bovineUserId: z.string({ error: "O usuário proprietário é obrigatório." })
        .min(1, "O usuário proprietário é obrigatório."),
    createdAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
});

export const createDisposalSchema = z.object({
    date: z.coerce.date().optional(),
    reason: disposalReasonEnum.nonoptional({error: "A razão é obrigatória"}),
    observation: z.string().optional(),
    // ── Financial (Phase 1: prices) — all optional/nullable ──────
    salePrice: z.coerce.number({ error: "O preço deve ser um número." })
        .nonnegative({ message: "O preço não pode ser negativo." })
        .optional()
        .nullable(),
    buyer: z.string().optional().nullable(),
    saleWeightKg: z.coerce.number({ error: "O peso deve ser um número." })
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .max(5000, { message: "O peso deve ser no máximo 5000 kg." })
        .optional()
        .nullable(),
    bovineEarTag: z.string({ error: "O brinco do animal é obrigatório." })
        .min(1, "O brinco do animal é obrigatório."),
});

export type Disposal = z.infer<typeof disposalZodSchema>;
export type CreateDisposal = z.infer<typeof createDisposalSchema>;
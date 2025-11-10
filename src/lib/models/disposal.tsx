import z from "zod";


export const disposalReasonEnum = z.enum(['venda', 'finalizado', 'morte']);

export const disposalZodSchema = z.object({
    id: z.string().optional(),
    date: z.coerce.date(),
    reason: disposalReasonEnum.nonoptional({error: "A rasão é obrigatoria"}),
    observation: z.string().optional(),
    bovineEarTag: z.string({ error: "O brinco do animal é obrigatório." })
        .min(1, "O brinco do animal é obrigatório."),
    bovineUserId: z.string({ error: "O usuário proprietário é obrigatório." })
        .min(1, "O usuário proprietário é obrigatório."),
    createdAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
});

export const createDisposalSchema = z.object({
    date: z.coerce.date().optional(),
    reason: disposalReasonEnum.nonoptional({error: "A rasão é obrigatoria"}),
    observation: z.string().optional(),
    bovineEarTag: z.string({ error: "O brinco do animal é obrigatório." })
        .min(1, "O brinco do animal é obrigatório."),
});

export type Disposal = z.infer<typeof disposalZodSchema>;
export type CreateDisposal = z.infer<typeof createDisposalSchema>;
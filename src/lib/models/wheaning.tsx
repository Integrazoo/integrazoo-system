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



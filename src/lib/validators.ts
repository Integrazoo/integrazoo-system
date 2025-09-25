import z from "zod";


const bovineSexEnum = z.enum(["macho", "fêmea"], {
    error: "O sexo é obrigatório e deve ser 'macho' ou 'fêmea'."
});

const bovineStatusEnum = z.enum(['ativo', 'vendido', 'finalizado', 'morto']);

const breedingEnum = z.enum(['monta', 'inseminação artificial']);

export const bovineZodSchema = z.object({
    earTag: z.string({ error: "O brinco é obrigatório." })
        .min(1, "O brinco é obrigatório."),
    name: z.string().optional(),
    sex: bovineSexEnum,
    status: bovineStatusEnum.default('ativo'),
    breed: z.string().optional(),
    mark: z.string().optional(),
    breeding: breedingEnum.optional(),
    observation: z.string().optional(),


    dateOfBirth: z.coerce.date<Date>().optional(),
    weightInBirthKG: z.coerce.number<Number>({
        error: "O peso deve ser um número.",
    })
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .optional()
        .nullable(),

    fatherEarTag: z.string().optional(),
    fatherName: z.string().optional(),
    fatherBreed: z.string().optional(),

    motherEarTag: z.string().optional(),
    motherName: z.string().optional(),
    motherBreed: z.string().optional(),


});

export type Bovine = z.infer<typeof bovineZodSchema>;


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
        .nullable(),

    bovineEarTag: z.string({
        error: "A identificação (brinco) do bovino é obrigatória.",
    }).min(1, "A identificação (brinco) do bovino é obrigatória."),

    bovineUserId: z.string().optional(),

    createdAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().optional(),
});


export const weighingZodSchemaArray = z.array(weighingZodSchema);

export type Weighing = z.infer<typeof weighingZodSchema>;
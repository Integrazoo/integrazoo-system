import z from "zod";

const bovineSexEnum = z.enum(["macho", "fêmea"], {
    error: "O sexo é obrigatório e deve ser 'macho' ou 'fêmea'."
});

export const bovineStatusEnum = z.enum(['ativo', 'vendido', 'finalizado', 'morto']);

const breedingEnum = z.enum(['monta', 'inseminação artificial']);

// Schema for API validation (expects string for dateOfBirth)
export const bovineZodSchema = z.object({
    earTag: z.string({ error: "O brinco é obrigatório." })
        .min(1, "O brinco é obrigatório."),
    name: z.string().optional(),
    sex: bovineSexEnum,
    status: bovineStatusEnum.default('ativo'),
    breed: z.string({error: "A raça é obrigatória." }).nonempty({error: "A raça é obrigatória."}),
    mark: z.string().optional(),
    breeding: breedingEnum.optional(),
    observation: z.string().optional(),

    dateOfBirth: z.string()
      .nullable()
      .optional()
      .transform((dateString) => {
        if (!dateString) {
            return undefined;
        }

        const date = new Date(dateString); 
        
        const userTimezoneOffset = date.getTimezoneOffset() * 60000; 
        
        return new Date(date.getTime() + userTimezoneOffset);
    }),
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

// Schema for form validation (accepts Date for dateOfBirth)
export const bovineFormSchema = z.object({
    earTag: z.string({ error: "O brinco é obrigatório." })
        .min(1, "O brinco é obrigatório."),
    name: z.string().optional(),
    sex: bovineSexEnum,
    status: bovineStatusEnum.default('ativo'),
    breed: z.string({error: "A raça é obrigatória." }).nonempty({error: "A raça é obrigatória."}),
    mark: z.string().optional(),
    breeding: breedingEnum.optional(),
    observation: z.string().optional(),

    dateOfBirth: z.date()
      .nullable()
      .optional(),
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
export type BovineForm = z.infer<typeof bovineFormSchema>;

export type MatrizRow = {
  earTag: string
  name: string | null
  breed: string | null
  dateOfBirth: string | null
  eventCount: number
}

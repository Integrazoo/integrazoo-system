import z from "zod";

const bovineSexEnum = z.enum(["macho", "fêmea"], {
    error: "O sexo é obrigatório e deve ser 'macho' ou 'fêmea'."
});

export const bovineStatusEnum = z.enum(['ativo', 'vendido', 'finalizado', 'morto']);

const breedingEnum = z.enum(['monta', 'inseminação artificial']);

// Schema for API validation (expects string for dateOfBirth)
export const bovineZodSchema = z.object({
    id: z.uuid().optional(),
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

        // For a date-only value (YYYY-MM-DD), build the date in local time so it
        // round-trips to the same calendar day instead of being shifted by the
        // UTC-midnight parse plus a timezone-offset correction (double offset).
        const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
        if (dateOnlyMatch) {
            const [, year, month, day] = dateOnlyMatch;
            return new Date(Number(year), Number(month) - 1, Number(day));
        }

        return new Date(dateString);
    }),
    weightInBirthKG: z.coerce.number<Number>({
        error: "O peso deve ser um número.",
    })
        .int({ message: "O peso deve ser um número inteiro." })
        .positive({ message: "O peso deve ser positivo." })
        .max(2000, { message: "O peso deve ser no máximo 2000 kg." })
        .optional()
        .nullable(),

    // ── Financial (Phase 1: prices) ──────────────────────────────
    acquisitionCost: z.coerce.number({ error: "O custo deve ser um número." })
        .nonnegative({ message: "O custo não pode ser negativo." })
        .optional()
        .nullable(),
    acquisitionDate: z.string()
      .nullable()
      .optional()
      .transform((dateString) => {
        if (!dateString) {
            return undefined;
        }
        // Same local-Date transform as dateOfBirth (avoid UTC double-offset).
        const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
        if (dateOnlyMatch) {
            const [, year, month, day] = dateOnlyMatch;
            return new Date(Number(year), Number(month) - 1, Number(day));
        }
        return new Date(dateString);
    }),

    fatherEarTag: z.string().optional(),
    fatherName: z.string().optional(),
    fatherBreed: z.string().optional(),

    motherEarTag: z.string().optional(),
    motherName: z.string().optional(),
    motherBreed: z.string().optional(),

    // Paddock / pasture (piquete). NULL = "Sem piquete".
    currentPaddockId: z.string().optional().nullable(),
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
        .max(2000, { message: "O peso deve ser no máximo 2000 kg." })
        .optional()
        .nullable(),

    // ── Financial (Phase 1: prices) — native Date in the form ─────
    acquisitionCost: z.coerce.number({ error: "O custo deve ser um número." })
        .nonnegative({ message: "O custo não pode ser negativo." })
        .optional()
        .nullable(),
    acquisitionDate: z.date()
      .nullable()
      .optional(),

    fatherEarTag: z.string().optional(),
    fatherName: z.string().optional(),
    fatherBreed: z.string().optional(),

    motherEarTag: z.string().optional(),
    motherName: z.string().optional(),
    motherBreed: z.string().optional(),

    // Paddock / pasture (piquete). NULL = "Sem piquete".
    currentPaddockId: z.string().optional().nullable(),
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

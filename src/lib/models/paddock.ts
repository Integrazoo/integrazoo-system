import z from "zod";

// ── API schema (POST/PUT body validation; server stamps userId) ─────────────
// areaHectares is coerced (transport sends string|number) and may be null.
export const paddockZodSchema = z.object({
  id: z.string().optional(),
  name: z.string({ error: "O nome do piquete é obrigatório." })
    .min(1, "O nome do piquete é obrigatório."),
  areaHectares: z.coerce
    .number({ error: "A área deve ser um número." })
    .nonnegative({ message: "A área não pode ser negativa." })
    .optional()
    .nullable(),
  forageType: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  active: z.coerce.boolean().default(true),
});

// ── RHF form schema (native types) ──────────────────────────────────────────
export const paddockFormSchema = z.object({
  name: z.string({ error: "O nome do piquete é obrigatório." })
    .min(1, "O nome do piquete é obrigatório."),
  areaHectares: z
    .number({ error: "A área deve ser um número." })
    .nonnegative({ message: "A área não pode ser negativa." })
    .optional()
    .nullable(),
  forageType: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

export type Paddock = z.infer<typeof paddockZodSchema>;
export type PaddockForm = z.infer<typeof paddockFormSchema>;

// Read-model: a paddock enriched with computed stocking metrics.
export type PaddockWithStats = {
  id: string;
  name: string;
  areaHectares: number | null;
  forageType: string | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  // Live (status='ativo') animals currently in this paddock.
  headCount: number;
  // Summed animal units (liveweightKG / 450) over animals WITH a weight.
  totalUA: number;
  // UA/ha — null when area is missing/zero or no weights are available.
  uaPerHa: number | null;
  // How many live head were excluded from UA because they lack any weighing.
  excludedHeadCount: number;
};

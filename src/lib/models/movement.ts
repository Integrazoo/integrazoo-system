import z from "zod";

export const movementReasonEnum = z.enum([
  'rotacao',
  'manejo',
  'sanitario',
  'reproducao',
  'entrada',
  'outro',
]);

export type MovementReason = z.infer<typeof movementReasonEnum>;

// Human-readable labels for the UI.
export const MOVEMENT_REASON_LABELS: Record<MovementReason, string> = {
  rotacao: 'Rotação',
  manejo: 'Manejo',
  sanitario: 'Sanitário',
  reproducao: 'Reprodução',
  entrada: 'Entrada',
  outro: 'Outro',
};

// ── Single-move API schema (used internally / for a one-animal move) ────────
export const movementZodSchema = z.object({
  id: z.string().optional(),
  date: z.coerce.date().optional(),
  reason: movementReasonEnum.default('rotacao'),
  observation: z.string().optional().nullable(),
  // NULL toPaddockId = exit ("Sem piquete").
  toPaddockId: z.string().nullable(),
  bovineEarTag: z.string({ error: "O brinco do animal é obrigatório." })
    .min(1, "O brinco do animal é obrigatório."),
});

// ── Bulk-move API schema — the primary POST shape ───────────────────────────
// Moves N animals to ONE target paddock (or NULL = exit) in a single batch.
export const movePaddockZodSchema = z.object({
  toPaddockId: z.string().nullable(),
  earTags: z
    .array(z.string().min(1))
    .min(1, "Selecione ao menos um animal.")
    .max(500, "No máximo 500 animais por movimentação."),
  reason: movementReasonEnum.default('rotacao'),
  observation: z.string().optional().nullable(),
  date: z.coerce.date().optional(),
});

export type Movement = z.infer<typeof movementZodSchema>;
export type MovePaddock = z.infer<typeof movePaddockZodSchema>;

// Read-model row for the movement log (joins resolved paddock names).
export type MovementLogRow = {
  id: string;
  date: string;
  reason: MovementReason;
  observation: string | null;
  fromPaddockId: string | null;
  fromPaddockName: string | null;
  toPaddockId: string | null;
  toPaddockName: string | null;
  bovineEarTag: string;
};

import { z } from "zod";

import {
  bovineSexEnum,
  bovineStatusEnum,
  disposalReasonEnum,
  eventTypeEnum,
  healthEventTypeEnum,
  movementReasonEnum,
  protocolAudienceEnum,
  protocolScheduleEnum,
  reproductionEnum,
  reproductiveResultEnum,
} from "@/db/schema";

import { BACKUP_FORMAT, BACKUP_VERSION } from "./labels";

export {
  BACKUP_FORMAT,
  BACKUP_TABLE_KEYS,
  BACKUP_TABLE_LABELS,
  BACKUP_VERSION,
  type BackupTableKey,
} from "./labels";

/**
 * Account backup file format (v1).
 *
 * The file is account-agnostic: it never carries userId / bovineUserId, and
 * every generated id (paddock, events, movements, protocols) is re-minted on
 * import. Paddock ids are kept in the file only so bovine.currentPaddockId and
 * movements can be re-linked to the freshly created paddocks.
 */

// ── field helpers ────────────────────────────────────────────────────────────

/** ISO timestamp string → Date. Accepts the `...Z` output of JSON.stringify(Date). */
const timestamp = z.iso
  .datetime({ offset: true })
  .transform((s) => new Date(s));
const optionalTimestamp = timestamp.nullable().optional().default(null);

/** Postgres `date` column, kept as the `YYYY-MM-DD` string drizzle uses. */
const optionalDate = z.iso.date().nullable().optional().default(null);

/** Postgres `numeric` column, kept as the string drizzle (neon-http) uses. */
const optionalNumeric = z
  .string()
  .regex(/^-?\d+(\.\d+)?$/, "Número inválido.")
  .nullable()
  .optional()
  .default(null);

const optionalText = z.string().nullable().optional().default(null);
const optionalInt = z.number().int().nullable().optional().default(null);
const earTag = z.string().trim().min(1, "Brinco vazio.");

const timestamps = {
  createdAt: timestamp,
  updatedAt: timestamp,
};

// ── per-table schemas ────────────────────────────────────────────────────────

export const backupPaddockSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Nome do piquete vazio."),
  areaHectares: optionalNumeric,
  forageType: optionalText,
  notes: optionalText,
  active: z.boolean(),
  ...timestamps,
});

export const backupSanitaryProtocolSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Nome do protocolo vazio."),
  eventType: z.enum(healthEventTypeEnum.enumValues),
  productName: optionalText,
  audience: z.enum(protocolAudienceEnum.enumValues),
  minAgeMonths: optionalInt,
  maxAgeMonths: optionalInt,
  scheduleType: z.enum(protocolScheduleEnum.enumValues),
  intervalDays: optionalInt,
  scheduleMonths: z.array(z.number().int()).nullable().optional().default(null),
  graceDays: z.number().int(),
  withdrawalDays: optionalInt,
  active: z.boolean(),
  observation: optionalText,
  ...timestamps,
});

export const backupBovineSchema = z.object({
  earTag,
  name: optionalText,
  sex: z.enum(bovineSexEnum.enumValues),
  breed: optionalText,
  status: z.enum(bovineStatusEnum.enumValues),
  mark: optionalText,
  reproduction: z.enum(reproductionEnum.enumValues).nullable().optional().default(null),
  observation: optionalText,
  dateOfBirth: optionalDate,
  weightInBirthKG: optionalInt,
  acquisitionCost: optionalNumeric,
  acquisitionDate: optionalDate,
  fatherEarTag: optionalText,
  fatherName: optionalText,
  fatherBreed: optionalText,
  motherEarTag: optionalText,
  motherName: optionalText,
  motherBreed: optionalText,
  currentPaddockId: optionalText,
  ...timestamps,
});

export const backupWeighingSchema = z.object({
  id: z.string().min(1),
  date: timestamp,
  weightKG: z.number().int(),
  bovineEarTag: earTag,
  ...timestamps,
});

export const backupDisposalSchema = z.object({
  id: z.string().min(1),
  date: timestamp,
  observation: optionalText,
  reason: z.enum(disposalReasonEnum.enumValues),
  salePrice: optionalNumeric,
  buyer: optionalText,
  saleWeightKg: optionalInt,
  bovineEarTag: earTag,
  ...timestamps,
});

export const backupReproductiveEventSchema = z.object({
  id: z.string().min(1),
  date: timestamp,
  eventType: z.enum(eventTypeEnum.enumValues),
  result: z.enum(reproductiveResultEnum.enumValues).nullable().optional().default(null),
  bullEarTag: optionalText,
  bovineEarTag: earTag,
  observation: optionalText,
  ...timestamps,
});

export const backupHealthEventSchema = z.object({
  id: z.string().min(1),
  date: timestamp,
  eventType: z.enum(healthEventTypeEnum.enumValues),
  productName: optionalText,
  dose: optionalText,
  batchNumber: optionalText,
  withdrawalDays: optionalInt,
  nextDueDate: optionalTimestamp,
  observation: optionalText,
  cost: optionalNumeric,
  bovineEarTag: earTag,
  ...timestamps,
});

export const backupMovementSchema = z.object({
  id: z.string().min(1),
  date: timestamp,
  reason: z.enum(movementReasonEnum.enumValues),
  observation: optionalText,
  fromPaddockId: optionalText,
  toPaddockId: optionalText,
  bovineEarTag: earTag,
  createdAt: timestamp,
});

export const accountBackupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  exportedAt: timestamp,
  data: z.object({
    paddocks: z.array(backupPaddockSchema),
    sanitaryProtocols: z.array(backupSanitaryProtocolSchema),
    bovines: z.array(backupBovineSchema),
    weighings: z.array(backupWeighingSchema),
    disposals: z.array(backupDisposalSchema),
    reproductiveEvents: z.array(backupReproductiveEventSchema),
    healthEvents: z.array(backupHealthEventSchema),
    movements: z.array(backupMovementSchema),
  }),
});

export type AccountBackup = z.output<typeof accountBackupSchema>;
export type BackupData = AccountBackup["data"];
/**
 * Cross-row checks Zod cannot express: unique ear tags and paddock ids/names,
 * and that every reference points at a row present in the same file.
 * Returns human-readable errors; an empty array means the file is consistent.
 */
export function validateBackupReferences(data: BackupData): string[] {
  const errors: string[] = [];

  const tags = new Set<string>();
  data.bovines.forEach((b, i) => {
    if (tags.has(b.earTag)) {
      errors.push(`bovines[${i}]: brinco "${b.earTag}" repetido no arquivo.`);
    }
    tags.add(b.earTag);
  });

  const paddockIds = new Set<string>();
  const paddockNames = new Set<string>();
  data.paddocks.forEach((p, i) => {
    if (paddockIds.has(p.id)) {
      errors.push(`paddocks[${i}]: id de piquete "${p.id}" repetido no arquivo.`);
    }
    if (paddockNames.has(p.name)) {
      errors.push(`paddocks[${i}]: nome de piquete "${p.name}" repetido no arquivo.`);
    }
    paddockIds.add(p.id);
    paddockNames.add(p.name);
  });

  const checkPaddock = (path: string, id: string | null) => {
    if (id != null && !paddockIds.has(id)) {
      errors.push(`${path}: piquete "${id}" não existe no arquivo.`);
    }
  };

  data.bovines.forEach((b, i) =>
    checkPaddock(`bovines[${i}].currentPaddockId`, b.currentPaddockId),
  );

  const childTables = [
    "weighings",
    "disposals",
    "reproductiveEvents",
    "healthEvents",
    "movements",
  ] as const;
  for (const key of childTables) {
    data[key].forEach((row, i) => {
      if (!tags.has(row.bovineEarTag)) {
        errors.push(`${key}[${i}]: brinco "${row.bovineEarTag}" não existe no arquivo.`);
      }
    });
  }

  data.movements.forEach((m, i) => {
    checkPaddock(`movements[${i}].fromPaddockId`, m.fromPaddockId);
    checkPaddock(`movements[${i}].toPaddockId`, m.toPaddockId);
  });

  return errors;
}

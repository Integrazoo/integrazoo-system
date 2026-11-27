// Client-safe constants for the account backup (no drizzle/schema imports),
// so the backup dialog can label tables without bundling the DB schema.

export type BackupTableKey =
  | "paddocks"
  | "sanitaryProtocols"
  | "bovines"
  | "weighings"
  | "disposals"
  | "reproductiveEvents"
  | "healthEvents"
  | "movements";

export const BACKUP_TABLE_KEYS: BackupTableKey[] = [
  "paddocks",
  "sanitaryProtocols",
  "bovines",
  "weighings",
  "disposals",
  "reproductiveEvents",
  "healthEvents",
  "movements",
];

/** Labels shown to the user, in table order. */
export const BACKUP_TABLE_LABELS: Record<BackupTableKey, string> = {
  paddocks: "Piquetes",
  sanitaryProtocols: "Protocolos sanitários",
  bovines: "Animais",
  weighings: "Pesagens",
  disposals: "Saídas",
  reproductiveEvents: "Eventos reprodutivos",
  healthEvents: "Eventos sanitários",
  movements: "Movimentações de piquete",
};

export const BACKUP_FORMAT = "integrazoo-backup" as const;
export const BACKUP_VERSION = 1 as const;

import { pgTable, text, timestamp, boolean, pgEnum, date, numeric, integer, primaryKey, foreignKey, index, uniqueIndex } from "drizzle-orm/pg-core";


export const bovineSexEnum = pgEnum('bovine_sex', ['macho', 'fêmea']);
export const bovineStatusEnum = pgEnum('bovine_status', ['ativo', 'vendido', 'finalizado', 'morto']);
export const disposalReasonEnum = pgEnum('disposal_reason', ['venda', 'finalizado', 'morte']);
export const reproductionEnum = pgEnum('reproduction', ['monta', 'inseminação artificial']);
export const eventTypeEnum = pgEnum('event_type', ['inseminação', 'monta', 'diagnóstico de gestação', 'parto']);
export const reproductiveResultEnum = pgEnum('reproductive_result', ['positiva', 'negativa', 'normal', 'cesarea', 'inconclusiva', 'na']);
export const healthEventTypeEnum = pgEnum('health_event_type', ['vacinação', 'vermifugação', 'tratamento', 'exame', 'consulta veterinária', 'outro']);
export const protocolAudienceEnum = pgEnum('protocol_audience', ['todos', 'machos', 'fêmeas', 'bezerros', 'novilhas']);
export const protocolScheduleEnum = pgEnum('protocol_schedule', ['intervalo', 'calendario']);
export const movementReasonEnum = pgEnum('movement_reason', ['rotacao', 'manejo', 'sanitario', 'reproducao', 'entrada', 'outro']);

export const userRoleEnum = pgEnum('user_role', ['USER', 'ADMIN']);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: userRoleEnum("role").default('USER').notNull(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const bovine = pgTable("bovine", {
  earTag: text("ear_tag").notNull(),
  name: text("name"), // A given name, which can be optional
  sex: bovineSexEnum("sex").notNull(),
  breed: text("breed"), // e.g., "Angus", "Holstein"
  status: bovineStatusEnum("status").default('ativo').notNull(),
  mark: text('mark'),

  reproduction: reproductionEnum('reproduction'),
  observation: text('observation'),

  //------------Birth------------------
  dateOfBirth: date("date_of_birth"),
  weightInBirthKG: integer(),

  //-----------Financial (Phase 1: prices)------------
  acquisitionCost: numeric("acquisition_cost", { precision: 12, scale: 2 }),
  acquisitionDate: date("acquisition_date"),

  //-----------Genealogy---------------
  //Father info
  fatherEarTag: text('father_ear_tag'),
  fatherName: text('father_name'),
  fatherBreed: text('father_breed'),

  //Mother info
  motherEarTag: text('mother_ear_tag'),
  motherName: text('mother_name'),
  motherBreed: text('mother_breed'),

  //User that this bovine belongs
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),

  //-----------Paddock / pasture (piquete) — Phase 1------------
  // Current paddock the animal is in. NULL = "Sem piquete". The FK is declared
  // in the table callback below (not inline) to break the bovine<->paddock
  // declaration cycle: paddock is declared AFTER bovine and referenced lazily.
  currentPaddockId: text("current_paddock_id"),

  // Timestamps for record-keeping
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
},
  (bovine) => {
    return [
      primaryKey({ columns: [bovine.earTag, bovine.userId] }),
      index("bovine_user_status_idx").on(bovine.userId, bovine.status),
      index("bovine_user_sex_idx").on(bovine.userId, bovine.sex),
      index("bovine_user_paddock_idx").on(bovine.userId, bovine.currentPaddockId),
      // Lazy thunk: paddock is declared AFTER this table. onDelete SET NULL so
      // deleting a paddock leaves its animals "Sem piquete" rather than orphaned.
      foreignKey({
        columns: [bovine.currentPaddockId],
        foreignColumns: [paddock.id],
      }).onDelete("set null"),
    ];
  }
);

export const weighing = pgTable("weighing", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),

  date: timestamp("date").defaultNow().notNull(),
  weightKG: integer("weight_kg").notNull(),
  bovineEarTag: text("bovine_ear_tag").notNull(),
  bovineUserId: text("bovine_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => {
  return [
    foreignKey({
      columns: [table.bovineEarTag, table.bovineUserId],
      foreignColumns: [bovine.earTag, bovine.userId]
    }).onDelete("cascade"),
    index("weighing_user_eartag_idx").on(table.bovineUserId, table.bovineEarTag),
    index("weighing_user_date_idx").on(table.bovineUserId, table.date),
  ];
});

export const disposal = pgTable("disposal", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  date: timestamp("date").defaultNow().notNull(),
  observation: text('observation'),
  reason: disposalReasonEnum('reason').notNull(),

  //-----------Financial (Phase 1: prices)------------
  salePrice: numeric("sale_price", { precision: 12, scale: 2 }),
  buyer: text("buyer"),
  saleWeightKg: integer("sale_weight_kg"),

  bovineEarTag: text("bovine_ear_tag").notNull(),
  bovineUserId: text("bovine_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => {
  return [
    foreignKey({
      columns: [table.bovineEarTag, table.bovineUserId],
      foreignColumns: [bovine.earTag, bovine.userId]
    }).onDelete("cascade"),
    index("disposal_user_eartag_idx").on(table.bovineUserId, table.bovineEarTag),
  ];
});

// Tabela para Inseminações, Montas e Diagnósticos
export const reproductiveEvent = pgTable("reproductive_event", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  date: timestamp("date").defaultNow().notNull(),
  eventType: eventTypeEnum().notNull(),

  // 'positiva', 'negativa' (para diagnóstico)
  // 'normal', 'cesárea' (para parto)
  result: reproductiveResultEnum('result'),

  // O Touro usado (se for IA ou monta controlada)
  bullEarTag: text("bull_ear_tag"),

  // A fêmea que sofreu o manejo
  bovineEarTag: text("bovine_ear_tag").notNull(),

  bovineUserId: text("bovine_user_id").notNull(),
  observation: text('observation'),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => {
  return [
    foreignKey({
      columns: [table.bovineEarTag, table.bovineUserId],
      foreignColumns: [bovine.earTag, bovine.userId]
    }).onDelete("cascade"),
    index("reproductive_event_user_eartag_idx").on(table.bovineUserId, table.bovineEarTag),
  ];
});

// Idempotency ledger for batch / chute-day session submissions.
// The PK is the client-supplied idempotencyKey (NOT auto-generated) so a
// replayed batch POST short-circuits instead of re-inserting its rows.
export const batchCommit = pgTable("batch_commit", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const healthEvent = pgTable("health_event", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  date: timestamp("date").defaultNow().notNull(),
  eventType: healthEventTypeEnum().notNull(),
  productName: text("product_name"),
  dose: text("dose"),
  batchNumber: text("batch_number"),
  withdrawalDays: integer("withdrawal_days"),
  nextDueDate: timestamp("next_due_date"),
  observation: text("observation"),
  // Phase-2 seed (dormant): per-event cost for the future cost ledger.
  // Intentionally NOT surfaced in any report yet.
  cost: numeric("cost", { precision: 12, scale: 2 }),
  bovineEarTag: text("bovine_ear_tag").notNull(),
  bovineUserId: text("bovine_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => {
  return [
    foreignKey({
      columns: [table.bovineEarTag, table.bovineUserId],
      foreignColumns: [bovine.earTag, bovine.userId]
    }).onDelete("cascade"),
    index("health_event_user_eartag_idx").on(table.bovineUserId, table.bovineEarTag),
    index("health_event_next_due_date_idx").on(table.nextDueDate),
  ];
});

// Herd-wide sanitary / vaccination protocols.
// No FK to bovine: a protocol describes a rule applied across the whole herd,
// not a per-animal record. Compliance is computed on read by matching against
// healthEvent history. Carries BOTH schedule modes from day one (interval and
// calendar) so calendar campaigns need no later migration.
export const sanitaryProtocol = pgTable("sanitary_protocol", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  // Reuses healthEventTypeEnum so it matches healthEvent.eventType exactly.
  eventType: healthEventTypeEnum("event_type").notNull(),
  productName: text("product_name"),
  audience: protocolAudienceEnum("audience").default('todos').notNull(),
  minAgeMonths: integer("min_age_months"),
  maxAgeMonths: integer("max_age_months"),
  scheduleType: protocolScheduleEnum("schedule_type").notNull(),
  // Set when scheduleType === 'intervalo'.
  intervalDays: integer("interval_days"),
  // Set when scheduleType === 'calendario', e.g. {4,10} for April + October.
  scheduleMonths: integer("schedule_months").array(),
  graceDays: integer("grace_days").default(15).notNull(),
  withdrawalDays: integer("withdrawal_days"),
  active: boolean("active").default(true).notNull(),
  observation: text("observation"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => {
  return [
    index("sanitary_protocol_user_active_idx").on(table.userId, table.active),
    index("sanitary_protocol_user_event_idx").on(table.userId, table.eventType),
  ];
});

// ── Paddock / pasture (piquete) — Phase 1 ───────────────────────────────────
// Declared AFTER bovine so the bovine.currentPaddockId FK callback (which uses a
// lazy () => paddock thunk) resolves without a declaration cycle.
export const paddock = pgTable("paddock", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  areaHectares: numeric("area_hectares", { precision: 10, scale: 2 }),
  forageType: text("forage_type"),
  notes: text("notes"),
  active: boolean("active").default(true).notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => {
  return [
    // Paddock name unique per rancher -> POST returns 409 on a duplicate name.
    uniqueIndex("paddock_user_name_unique_idx").on(table.userId, table.name),
    index("paddock_user_active_idx").on(table.userId, table.active),
  ];
});

// Movement log — captures every animal move so v2 reports (residency-days,
// rotation cadence, per-animal movement timeline) are pure read-side.
// A NULL toPaddockId means the animal EXITED to "Sem piquete" (or was disposed).
export const bovinePaddockMovement = pgTable("bovine_paddock_movement", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  date: timestamp("date").defaultNow().notNull(),
  reason: movementReasonEnum("reason").default('rotacao').notNull(),
  observation: text("observation"),
  // FK to paddock.id; SET NULL on delete so the log survives paddock removal.
  fromPaddockId: text("from_paddock_id").references(() => paddock.id, { onDelete: "set null" }),
  toPaddockId: text("to_paddock_id").references(() => paddock.id, { onDelete: "set null" }),
  bovineEarTag: text("bovine_ear_tag").notNull(),
  bovineUserId: text("bovine_user_id").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => {
  return [
    // Composite FK to bovine (copied verbatim from weighing/disposal pattern).
    foreignKey({
      columns: [table.bovineEarTag, table.bovineUserId],
      foreignColumns: [bovine.earTag, bovine.userId]
    }).onDelete("cascade"),
    index("bovine_paddock_movement_user_eartag_idx").on(table.bovineUserId, table.bovineEarTag),
    index("bovine_paddock_movement_topaddock_date_idx").on(table.toPaddockId, table.date),
  ];
});
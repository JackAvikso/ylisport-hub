import {
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const eventStatus = pgEnum("event_status", [
  "draft",
  "active",
  "finished",
]);
export const userStatus = pgEnum("user_status", ["active", "blocked"]);
export const eventRole = pgEnum("event_role", [
  "admin",
  "entrant",
  "representative",
]);
export const sex = pgEnum("sex", ["M", "N"]);
export const sportForm = pgEnum("sport_form", ["individual", "team"]);
export const sexMode = pgEnum("sex_mode", ["mixed", "separate"]);
export const resultType = pgEnum("result_type", [
  "points",
  "manual_place",
  "time",
  "points_and_time",
]);
export const sortDirection = pgEnum("sort_direction", [
  "ascending",
  "descending",
]);
export const combinedPrimary = pgEnum("combined_primary", ["points", "time"]);
export const entryCategory = pgEnum("entry_category", ["M", "N", "mixed"]);
export const entryKind = pgEnum("entry_kind", ["individual", "team"]);
export const entryStatus = pgEnum("entry_status", [
  "registered",
  "incomplete",
  "withdrawn",
]);
export const resultStatus = pgEnum("result_status", [
  "missing",
  "valid",
  "dsq",
  "dns",
]);
export const publicationState = pgEnum("publication_state", [
  "hidden",
  "preliminary",
  "final",
]);
export const resultLifecycle = pgEnum("result_lifecycle", [
  "empty",
  "editing",
  "locked",
  "final",
]);
export const publicationKind = pgEnum("publication_kind", [
  "sport",
  "performance",
  "activity",
]);
export const exportState = pgEnum("export_state", [
  "queued",
  "running",
  "completed",
  "failed",
]);
export const exportFormat = pgEnum("export_format", ["xlsx", "pdf", "zip"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: varchar("username", { length: 120 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    isSystemAdmin: boolean("is_system_admin").notNull().default(false),
    status: userStatus("status").notNull().default("active"),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [uniqueIndex("users_username_unique").on(table.username)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
    index("sessions_user_idx").on(table.userId),
  ],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    keyHash: varchar("key_hash", { length: 64 }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    windowStartedAt: timestamp("window_started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    blockedUntil: timestamp("blocked_until", { withTimezone: true }),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("login_attempts_key_unique").on(table.keyHash),
    index("login_attempts_blocked_idx").on(table.blockedUntil),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 240 }).notNull(),
    publicSlug: varchar("public_slug", { length: 160 }).notNull(),
    description: text("description"),
    location: varchar("location", { length: 240 }),
    logoPath: text("logo_path"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    status: eventStatus("status").notNull().default("draft"),
    representativeRegistrationOpen: boolean("representative_registration_open")
      .notNull()
      .default(false),
    representativeAwardsLockedAt: timestamp("representative_awards_locked_at", {
      withTimezone: true,
    }),
    ...timestamps,
  },
  (table) => [uniqueIndex("events_public_slug_unique").on(table.publicSlug)],
);

export const eventUsers = pgTable(
  "event_users",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: eventRole("role").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.userId] }),
    index("event_users_role_idx").on(table.eventId, table.role),
  ],
);

export const institutions = pgTable(
  "institutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 240 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 240 }).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("institutions_event_name_unique").on(
      table.eventId,
      table.normalizedName,
    ),
  ],
);

export const participants = pgTable(
  "participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    externalId: varchar("external_id", { length: 80 }),
    fullName: varchar("full_name", { length: 240 }),
    sex: sex("sex"),
    institutionId: uuid("institution_id").references(() => institutions.id, {
      onDelete: "restrict",
    }),
    comment: text("comment"),
    sourceRow: integer("source_row"),
    hasImportError: boolean("has_import_error").notNull().default(false),
    importErrors: jsonb("import_errors")
      .$type<string[]>()
      .notNull()
      .default([]),
    ...timestamps,
  },
  (table) => [
    index("participants_event_external_id_idx").on(
      table.eventId,
      table.externalId,
    ),
    index("participants_event_name_idx").on(table.eventId, table.fullName),
    index("participants_event_institution_idx").on(
      table.eventId,
      table.institutionId,
    ),
  ],
);

export const sports = pgTable(
  "sports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 240 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 240 }).notNull(),
    displayOrder: integer("display_order").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    form: sportForm("form").notNull(),
    sexMode: sexMode("sex_mode").notNull(),
    teamMaxSize: integer("team_max_size"),
    resultType: resultType("result_type").notNull(),
    pointsDirection: sortDirection("points_direction"),
    combinedPrimary: combinedPrimary("combined_primary"),
    timeHasSeparateStart: boolean("time_has_separate_start")
      .notNull()
      .default(false),
    includeInPerformance: boolean("include_in_performance")
      .notNull()
      .default(true),
    openToRepresentatives: boolean("open_to_representatives")
      .notNull()
      .default(false),
    registrationPaused: boolean("registration_paused").notNull().default(false),
    registrationDeadlineMinutes: integer("registration_deadline_minutes")
      .notNull()
      .default(15),
    settingsLocked: boolean("settings_locked").notNull().default(false),
    resultLifecycle: resultLifecycle("result_lifecycle")
      .notNull()
      .default("empty"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("sports_event_name_unique").on(
      table.eventId,
      table.normalizedName,
    ),
    uniqueIndex("sports_event_order_unique").on(
      table.eventId,
      table.displayOrder,
    ),
    index("sports_event_start_idx").on(table.eventId, table.startsAt),
  ],
);

export const representativeAssignments = pgTable(
  "representative_assignments",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.userId] }),
    index("representative_assignments_institution_idx").on(
      table.eventId,
      table.institutionId,
    ),
  ],
);

export const institutionMvpSelections = pgTable(
  "institution_mvp_selections",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    selectedByUserId: uuid("selected_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.institutionId] }),
    index("institution_mvp_participant_idx").on(
      table.eventId,
      table.participantId,
    ),
  ],
);

export const registrationLimits = pgTable(
  "registration_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sportId: uuid("sport_id")
      .notNull()
      .references(() => sports.id, { onDelete: "cascade" }),
    institutionId: uuid("institution_id")
      .notNull()
      .references(() => institutions.id, { onDelete: "cascade" }),
    category: entryCategory("category").notNull(),
    maximumEntries: integer("maximum_entries").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("registration_limits_scope_unique").on(
      table.sportId,
      table.institutionId,
      table.category,
    ),
  ],
);

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sportId: uuid("sport_id")
      .notNull()
      .references(() => sports.id, { onDelete: "cascade" }),
    kind: entryKind("kind").notNull(),
    teamName: varchar("team_name", { length: 240 }),
    normalizedTeamName: varchar("normalized_team_name", { length: 240 }),
    representedInstitutionId: uuid("represented_institution_id").references(
      () => institutions.id,
      { onDelete: "restrict" },
    ),
    category: entryCategory("category").notNull(),
    status: entryStatus("status").notNull().default("registered"),
    registeredByUserId: uuid("registered_by_user_id").references(
      () => users.id,
      { onDelete: "set null" },
    ),
    registrationWarningCodes: jsonb("registration_warning_codes")
      .$type<string[]>()
      .notNull()
      .default([]),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("entries_sport_team_name_unique").on(
      table.sportId,
      table.normalizedTeamName,
    ),
    index("entries_sport_category_idx").on(table.sportId, table.category),
    index("entries_represented_institution_idx").on(
      table.sportId,
      table.representedInstitutionId,
    ),
  ],
);

export const entryMembers = pgTable(
  "entry_members",
  {
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    participantId: uuid("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    memberOrder: integer("member_order").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.entryId, table.participantId] }),
    uniqueIndex("entry_members_order_unique").on(
      table.entryId,
      table.memberOrder,
    ),
    index("entry_members_participant_idx").on(table.participantId),
  ],
);

export const results = pgTable(
  "results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    status: resultStatus("status").notNull().default("missing"),
    points: numeric("points", { precision: 18, scale: 4 }),
    manualPlace: integer("manual_place"),
    startCentiseconds: integer("start_centiseconds"),
    finishCentiseconds: integer("finish_centiseconds"),
    elapsedCentiseconds: integer("elapsed_centiseconds"),
    rankFrom: integer("rank_from"),
    rankTo: integer("rank_to"),
    performancePoints: numeric("performance_points", {
      precision: 8,
      scale: 2,
    }),
    version: integer("version").notNull().default(1),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("results_entry_unique").on(table.entryId),
    index("results_status_idx").on(table.status),
  ],
);

export const resultImportErrors = pgTable(
  "result_import_errors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sportId: uuid("sport_id")
      .notNull()
      .references(() => sports.id, { onDelete: "cascade" }),
    sourceRow: integer("source_row").notNull(),
    rawData: jsonb("raw_data").$type<Record<string, unknown>>().notNull(),
    errors: jsonb("errors").$type<string[]>().notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("result_import_errors_sport_idx").on(table.sportId, table.resolvedAt),
  ],
);

export const sportLocks = pgTable(
  "sport_locks",
  {
    sportId: uuid("sport_id")
      .primaryKey()
      .references(() => sports.id, { onDelete: "cascade" }),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id, { onDelete: "cascade" }),
    acquiredAt: timestamp("acquired_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    heartbeatAt: timestamp("heartbeat_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("sport_locks_expiry_idx").on(table.expiresAt)],
);

export const publications = pgTable(
  "publications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    sportId: uuid("sport_id").references(() => sports.id, {
      onDelete: "cascade",
    }),
    kind: publicationKind("kind").notNull(),
    state: publicationState("state").notNull().default("hidden"),
    version: integer("version").notNull().default(1),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    publishedByUserId: uuid("published_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("publications_sport_unique")
      .on(table.sportId, table.kind)
      .where(sql`${table.sportId} is not null`),
    uniqueIndex("publications_report_unique")
      .on(table.eventId, table.kind)
      .where(sql`${table.sportId} is null`),
    index("publications_event_kind_idx").on(
      table.eventId,
      table.kind,
      table.state,
    ),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    eventId: uuid("event_id").references(() => events.id, {
      onDelete: "set null",
    }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    action: varchar("action", { length: 120 }).notNull(),
    entityType: varchar("entity_type", { length: 80 }).notNull(),
    entityId: text("entity_id"),
    previousValue: jsonb("previous_value").$type<Record<string, unknown>>(),
    nextValue: jsonb("next_value").$type<Record<string, unknown>>(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_logs_event_created_idx").on(table.eventId, table.createdAt),
  ],
);

export const exportJobs = pgTable(
  "export_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    sportId: uuid("sport_id").references(() => sports.id, {
      onDelete: "cascade",
    }),
    requestedByUserId: uuid("requested_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    format: exportFormat("format").notNull(),
    state: exportState("state").notNull().default("queued"),
    inputVersion: integer("input_version").notNull(),
    filePath: text("file_path"),
    errorMessage: text("error_message"),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    invalidatedAt: timestamp("invalidated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("export_jobs_state_idx").on(table.state, table.createdAt)],
);

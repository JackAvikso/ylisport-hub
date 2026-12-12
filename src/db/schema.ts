import { defaultLodgingCatalogId } from "@/lodging/constants";
export { defaultLodgingCatalogId } from "@/lodging/constants";
import {
  date,
  bigserial,
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  time,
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
  "awarder",
  "director",
]);
export const sex = pgEnum("sex", ["M", "N"]);
export const sportForm = pgEnum("sport_form", ["individual", "team"]);
export const sexMode = pgEnum("sex_mode", ["mixed", "separate"]);
export const resultType = pgEnum("result_type", [
  "points",
  "manual_place",
  "time",
  "points_and_time",
  "non_stop",
  "combined_stages",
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
export const lodgingUnitKind = pgEnum("lodging_unit_kind", [
  "hotel",
  "hostel",
  "house",
]);
export const lodgingBookingState = pgEnum("lodging_booking_state", [
  "available",
  "reserved",
]);
export const lodgingPriceGroup = pgEnum("lodging_price_group", [
  "hotel_single",
  "hotel_double",
  "hotel_quad",
  "hotel_suite",
  "hostel_double",
  "hostel_quad",
  "hostel_six",
  "house",
]);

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
    username: varchar("username", { length: 254 }).notNull(),
    email: varchar("email", { length: 254 }),
    displayName: varchar("display_name", { length: 120 }),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    passwordHash: text("password_hash").notNull(),
    isSystemAdmin: boolean("is_system_admin").notNull().default(false),
    status: userStatus("status").notNull().default("active"),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    appearance: varchar("appearance", { length: 5 }).notNull().default("light"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("users_username_unique").on(table.username),
    uniqueIndex("users_email_unique").on(sql`lower(${table.email})`),
  ],
);

export const passwordTokens = pgTable(
  "password_tokens",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("password_tokens_hash_unique").on(table.tokenHash)],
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

export const lodgingCatalogs = pgTable(
  "lodging_catalogs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 160 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 160 }).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("lodging_catalogs_name_unique").on(table.normalizedName),
  ],
);

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 240 }).notNull(),
    publicSlug: varchar("public_slug", { length: 160 }).notNull(),
    description: text("description"),
    organizerAnnouncement: text("organizer_announcement"),
    individualBillingPriceCents: integer("individual_billing_price_cents"),
    teamBillingPriceCents: integer("team_billing_price_cents"),
    location: varchar("location", { length: 240 }),
    logoPath: text("logo_path"),
    themeColor: varchar("theme_color", { length: 7 })
      .notNull()
      .default("#29B473"),
    lodgingEnabled: boolean("lodging_enabled").notNull().default(true),
    representativeBillingEnabled: boolean("representative_billing_enabled")
      .notNull()
      .default(false),
    lodgingCatalogId: uuid("lodging_catalog_id")
      .notNull()
      .default(defaultLodgingCatalogId)
      .references(() => lodgingCatalogs.id, { onDelete: "restrict" }),
    individualActivityTopEnabled: boolean("individual_activity_top_enabled")
      .notNull()
      .default(false),
    individualPodiumTopEnabled: boolean("individual_podium_top_enabled")
      .notNull()
      .default(false),
    activityCoefficient: integer("activity_coefficient").notNull().default(24),
    activityMinimumParticipants: integer("activity_minimum_participants")
      .notNull()
      .default(0),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    status: eventStatus("status").notNull().default("draft"),
    representativeRegistrationOpen: boolean("representative_registration_open")
      .notNull()
      .default(false),
    allowValuableParticipant: boolean("allow_valuable_participant")
      .notNull()
      .default(true),
    valuableParticipantDeadline: timestamp("valuable_participant_deadline", {
      withTimezone: true,
    }),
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

export const schoolCatalog = pgTable(
  "school_catalog",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: varchar("full_name", { length: 240 }).notNull(),
    logoPath: text("logo_path"),
    shortName: varchar("short_name", { length: 80 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 240 }).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("school_catalog_name_unique").on(table.normalizedName),
  ],
);

export const billingPayments = pgTable(
  "billing_payments",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schoolCatalog.id, { onDelete: "restrict" }),
    receivedCents: integer("received_cents").notNull(),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.schoolId] }),
    check(
      "billing_payments_received_nonnegative",
      sql`${table.receivedCents} >= 0`,
    ),
  ],
);

export const institutions = pgTable(
  "institutions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schoolCatalog.id, { onDelete: "restrict" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 240 }).notNull(),
    shortName: varchar("short_name", { length: 80 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 240 }).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("institutions_event_school_unique").on(
      table.eventId,
      table.schoolId,
    ),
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
    billingPriceCents: integer("billing_price_cents"),
    displayOrder: integer("display_order").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    form: sportForm("form").notNull(),
    sexMode: sexMode("sex_mode").notNull(),
    teamMaxSize: integer("team_max_size"),
    teamMinSize: integer("team_min_size"),
    teamMinWomen: integer("team_min_women"),
    hasFinalRound: boolean("has_final_round").notNull().default(false),
    allowMixedInstitutions: boolean("allow_mixed_institutions")
      .notNull()
      .default(false),
    pointsSegmentsCount: integer("points_segments_count"),
    resultType: resultType("result_type").notNull(),
    allowRectorDoublePoints: boolean("allow_rector_double_points")
      .notNull()
      .default(false),
    distanceUnit: text("distance_unit").$type<"cm" | "m">(),
    pointsDirection: sortDirection("points_direction"),
    timeDirection: sortDirection("time_direction"),
    combinedStages:
      jsonb("combined_stages").$type<
        import("@/domain/combined-stages").CombinedStage[]
      >(),
    combinedPrimary: combinedPrimary("combined_primary"),
    timeHasSeparateStart: boolean("time_has_separate_start")
      .notNull()
      .default(false),
    includeInPerformance: boolean("include_in_performance")
      .notNull()
      .default(true),
    tournamentUrl: text("tournament_url"),
    openToRepresentatives: boolean("open_to_representatives")
      .notNull()
      .default(false),
    registrationPaused: boolean("registration_paused").notNull().default(false),
    registrationDeadlineMinutes: integer("registration_deadline_minutes")
      .notNull()
      .default(15),
    settingsLocked: boolean("settings_locked").notNull().default(false),
    showLivePreliminary: boolean("show_live_preliminary"),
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

export const lodgingUnits = pgTable(
  "lodging_units",
  {
    catalogId: uuid("catalog_id")
      .notNull()
      .default(defaultLodgingCatalogId)
      .references(() => lodgingCatalogs.id, { onDelete: "restrict" }),
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 160 }).notNull(),
    kind: lodgingUnitKind("kind").notNull(),
    displayOrder: integer("display_order").notNull(),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("lodging_units_name_unique").on(table.catalogId, table.name),
    uniqueIndex("lodging_units_order_unique").on(
      table.catalogId,
      table.displayOrder,
    ),
  ],
);

export const lodgingRooms = pgTable(
  "lodging_rooms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => lodgingUnits.id, { onDelete: "cascade" }),
    roomNumber: varchar("room_number", { length: 40 }).notNull(),
    floor: varchar("floor", { length: 80 }),
    roomType: varchar("room_type", { length: 160 }).notNull(),
    capacity: integer("capacity").notNull(),
    priceGroup: lodgingPriceGroup("price_group").notNull(),
    largeRoomNote: boolean("large_room_note").notNull().default(false),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("lodging_rooms_unit_number_unique").on(
      table.unitId,
      table.roomNumber,
    ),
    index("lodging_rooms_unit_idx").on(table.unitId, table.active),
  ],
);

export const lodgingSchools = pgTable(
  "lodging_schools",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schoolCatalog.id, { onDelete: "restrict" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 240 }).notNull(),
    normalizedName: varchar("normalized_name", { length: 240 }).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("lodging_schools_event_school_unique").on(
      table.eventId,
      table.schoolId,
    ),
    uniqueIndex("lodging_schools_event_name_unique").on(
      table.eventId,
      table.normalizedName,
    ),
  ],
);

export const lodgingRepresentativeAssignments = pgTable(
  "lodging_representative_assignments",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lodgingSchoolId: uuid("lodging_school_id")
      .notNull()
      .references(() => lodgingSchools.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.userId] }),
    index("lodging_representative_school_idx").on(
      table.eventId,
      table.lodgingSchoolId,
    ),
  ],
);

export const lodgingSettings = pgTable("lodging_settings", {
  eventId: uuid("event_id")
    .primaryKey()
    .references(() => events.id, { onDelete: "cascade" }),
  representativeOpen: boolean("representative_open").notNull().default(false),
  representativeDeadline: date("representative_deadline"),
  representativeDeadlineTime: time("representative_deadline_time", {
    precision: 0,
  }),
  ...timestamps,
});

export const lodgingEventPrices = pgTable(
  "lodging_event_prices",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    priceGroup: lodgingPriceGroup("price_group").notNull(),
    priceCents: integer("price_cents").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.priceGroup] })],
);

export const lodgingBookings = pgTable(
  "lodging_bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => lodgingUnits.id, { onDelete: "restrict" }),
    roomId: uuid("room_id").references(() => lodgingRooms.id, {
      onDelete: "restrict",
    }),
    lodgingSchoolId: uuid("lodging_school_id").references(
      () => lodgingSchools.id,
      { onDelete: "set null" },
    ),
    organizerAssigned: boolean("organizer_assigned").notNull().default(false),
    sponsorAssigned: boolean("sponsor_assigned").notNull().default(false),
    // Kept during rolling deploys so the previous release can still read bookings.
    state: lodgingBookingState("state").notNull().default("available"),
    priceOverrideCents: integer("price_override_cents"),
    wantsThursday: boolean("wants_thursday").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    check("lodging_bookings_available_only", sql`${table.state} = 'available'`),
    uniqueIndex("lodging_bookings_event_room_unique")
      .on(table.eventId, table.roomId)
      .where(sql`${table.roomId} is not null`),
    uniqueIndex("lodging_bookings_event_house_unique")
      .on(table.eventId, table.unitId)
      .where(sql`${table.roomId} is null`),
    index("lodging_bookings_school_idx").on(
      table.eventId,
      table.lodgingSchoolId,
    ),
  ],
);

export const lodgingRoomDetails = pgTable(
  "lodging_room_details",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    roomId: uuid("room_id")
      .notNull()
      .references(() => lodgingRooms.id, { onDelete: "restrict" }),
    info: text("info"),
    extraBed: boolean("extra_bed").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.roomId] })],
);

export const lodgingGuests = pgTable(
  "lodging_guests",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    roomId: uuid("room_id")
      .notNull()
      .references(() => lodgingRooms.id, { onDelete: "restrict" }),
    slotNumber: integer("slot_number").notNull(),
    birthDate: date("birth_date"),
    fullName: varchar("full_name", { length: 240 }).notNull(),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.eventId, table.roomId, table.slotNumber] }),
    index("lodging_guests_event_idx").on(table.eventId),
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

export const sportOrganizerLinks = pgTable(
  "sport_organizer_links",
  {
    sportId: uuid("sport_id")
      .primaryKey()
      .references(() => sports.id, { onDelete: "cascade" }),
    token: varchar("token", { length: 80 }),
    createdAt: timestamp("created_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("sport_organizer_links_token_unique").on(table.token),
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
    finalQualified: boolean("final_qualified").notNull().default(false),
    finalResult:
      jsonb("final_result").$type<
        import("@/domain/results-ranking").FinalRoundResult
      >(),
    pointSegments: jsonb("point_segments").$type<Array<string | null>>(),
    combinedValues: jsonb("combined_values").$type<Array<number | null>>(),
    points: numeric("points", { precision: 18, scale: 4 }),
    manualPlace: integer("manual_place"),
    startCentiseconds: integer("start_centiseconds"),
    finishCentiseconds: integer("finish_centiseconds"),
    elapsedCentiseconds: integer("elapsed_centiseconds"),
    shotPutCentimeters: integer("shot_put_centimeters"),
    longJumpCentimeters: integer("long_jump_centimeters"),
    rankFrom: integer("rank_from"),
    rankTo: integer("rank_to"),
    isRector: boolean("is_rector").notNull().default(false),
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

export const resultErrorReports = pgTable(
  "result_error_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    sportId: uuid("sport_id").references(() => sports.id, {
      onDelete: "cascade",
    }),
    participantExternalId: varchar("participant_external_id", {
      length: 80,
    }).notNull(),
    problem: text("problem").notNull(),
    internalNote: text("internal_note").notNull().default(""),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedByUserId: uuid("resolved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    index("result_error_reports_event_open_idx").on(
      table.eventId,
      table.resolvedAt,
      table.createdAt,
    ),
  ],
);

export const systemIssueArchives = pgTable(
  "system_issue_archives",
  {
    issueKey: varchar("issue_key", { length: 240 }).primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    sportId: uuid("sport_id").references(() => sports.id, {
      onDelete: "set null",
    }),
    source: varchar("source", { length: 80 }).notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    href: text("href").notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedByUserId: uuid("resolved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
  },
  (table) => [index("system_issue_archives_event_idx").on(table.eventId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    eventId: uuid("event_id").references(() => events.id, {
      onDelete: "cascade",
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

export const awardReviewChecks = pgTable(
  "award_review_checks",
  {
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    itemKey: varchar("item_key", { length: 80 }).notNull(),
    sportId: uuid("sport_id").references(() => sports.id, {
      onDelete: "cascade",
    }),
    checkedByUserId: uuid("checked_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    checkedAt: timestamp("checked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    awardedAt: timestamp("awarded_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.eventId, table.itemKey] })],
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

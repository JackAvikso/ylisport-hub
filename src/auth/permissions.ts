export type AuthRole =
  "system_admin" | "admin" | "entrant" | "representative" | "viewer";

export const actions = [
  "event:create",
  "event:update",
  "event:delete",
  "user:manage",
  "participant:import",
  "participant:view",
  "participant:update",
  "sport:create",
  "sport:update",
  "sport:delete",
  "sport:reorder",
  "registration:manage_all",
  "registration:manage_own_school",
  "registration_limits:manage",
  "result:manage",
  "result:publish",
  "report:publish",
  "result:finalize",
  "lock:force_release",
  "audit:view",
  "lodging:view",
  "export:create",
  "public:view",
] as const;

export type Action = (typeof actions)[number];

const permissions: Record<AuthRole, ReadonlySet<Action>> = {
  system_admin: new Set(actions),
  admin: new Set(actions),
  entrant: new Set([
    "participant:view",
    "sport:create",
    "sport:update",
    "registration:manage_all",
    "result:manage",
    "result:publish",
    "result:finalize",
    "audit:view",
    "export:create",
    "public:view",
  ]),
  representative: new Set([
    "participant:view",
    "registration:manage_own_school",
    "lodging:view",
    "public:view",
  ]),
  viewer: new Set(["public:view"]),
};

export function can(role: AuthRole, action: Action): boolean {
  return permissions[role].has(action);
}

export function assertCan(role: AuthRole, action: Action): void {
  if (!can(role, action)) {
    throw new Error("Sul puudub selle toimingu tegemiseks õigus.");
  }
}

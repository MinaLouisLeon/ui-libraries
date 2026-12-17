import { LOOK_VERSION } from "../version";

/** Upgrades a look file from version `from` to `from + 1`. Takes and returns plain JSON. */
export type LookMigration = {
  from: number;
  migrate(look: Record<string, unknown>): Record<string, unknown>;
};

/** One entry per format change, in order. Empty while the format is at version 1. */
export const LOOK_MIGRATIONS: readonly LookMigration[] = [];

export type MigrationResult =
  { ok: true; look: unknown; migratedFrom: number | null } | { ok: false; message: string };

/** Brings a parsed look file up to LOOK_VERSION. Leaves anything that isn't an object unchanged. */
export function migrateLook(raw: unknown): MigrationResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: true, look: raw, migratedFrom: null };
  }
  const version = (raw as Record<string, unknown>).lookVersion;
  if (typeof version !== "number" || !Number.isInteger(version)) {
    return { ok: true, look: raw, migratedFrom: null };
  }
  if (version > LOOK_VERSION) {
    return {
      ok: false,
      message: `This look file uses format version ${version}, newer than this library supports (${LOOK_VERSION}). Update @mihawksolutions/core.`,
    };
  }
  if (version === LOOK_VERSION) return { ok: true, look: raw, migratedFrom: null };

  let look = raw as Record<string, unknown>;
  for (let from = version; from < LOOK_VERSION; from++) {
    const step = LOOK_MIGRATIONS.find((migration) => migration.from === from);
    if (!step) {
      return { ok: false, message: `No migration from look format version ${from}` };
    }
    look = { ...step.migrate(look), lookVersion: from + 1 };
  }
  return { ok: true, look, migratedFrom: version };
}

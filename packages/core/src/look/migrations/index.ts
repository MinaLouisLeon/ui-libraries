import { LOOK_VERSION } from "../version";
import { LookMigrationError, migrateV1 } from "./v1";

/** Upgrades a look file from version `from` to `from + 1`. Takes and returns plain JSON. */
export type LookMigration = {
  from: number;
  migrate(look: Record<string, unknown>): Record<string, unknown>;
};

/** One entry per format change, in order. */
export const LOOK_MIGRATIONS: readonly LookMigration[] = [{ from: 1, migrate: migrateV1 }];

export type MigrationResult =
  | { ok: true; look: unknown; migratedFrom: number | null }
  | {
      ok: false;
      /** "newer": a format this library doesn't know yet; "failed": a step couldn't carry it over. */
      reason: "newer" | "failed";
      /** Where in the file (the old file's path for a failed step). */
      path: (string | number)[];
      message: string;
    };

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
      reason: "newer",
      path: ["lookVersion"],
      message: `This look file uses format version ${version}, newer than this library supports (${LOOK_VERSION}). Update @mihawksolutions/core.`,
    };
  }
  if (version === LOOK_VERSION) return { ok: true, look: raw, migratedFrom: null };

  let look = raw as Record<string, unknown>;
  for (let from = version; from < LOOK_VERSION; from++) {
    const step = LOOK_MIGRATIONS.find((migration) => migration.from === from);
    if (!step) {
      return {
        ok: false,
        reason: "failed",
        path: ["lookVersion"],
        message: `No migration from look format version ${from}`,
      };
    }
    try {
      look = { ...step.migrate(look), lookVersion: from + 1 };
    } catch (error) {
      if (!(error instanceof LookMigrationError)) throw error;
      return { ok: false, reason: "failed", path: [...error.path], message: error.message };
    }
  }
  return { ok: true, look, migratedFrom: version };
}

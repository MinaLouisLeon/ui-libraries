import type { EffectRegistry, LookFile, LookIssue, Tokens } from "@mihawksolutions/core";
import { Tokens as TokensSchema } from "@mihawksolutions/core";
import type { LookImport } from "./ops";
import { readLook } from "./ops";

/**
 * Look and tokens files as text: what export writes and what import reads. Pure, so the web app
 * (downloads/uploads) and mihawk-design (real files) share it.
 */

/** "Brand default" → "brand-default.look.json". */
export function lookFileName(look: LookFile): string {
  const slug = look.name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "look"}.look.json`;
}

/** The look as a file: two-space JSON with a final newline, only the stored (non-default) values. */
export function lookFileText(look: LookFile): string {
  return `${JSON.stringify(look, null, 2)}\n`;
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false; issue: LookIssue } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (error) {
    return {
      ok: false,
      issue: {
        code: "invalid-structure",
        path: [],
        message: `Not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      },
    };
  }
}

/** A look file's text → a look ready to edit, or the problems with their exact paths. */
export function readLookText(text: string, registry: EffectRegistry): LookImport {
  const json = parseJson(text);
  return json.ok ? readLook(json.value, registry) : { ok: false, issues: [json.issue] };
}

export type TokensImport = { ok: true; tokens: Tokens } | { ok: false; issues: LookIssue[] };

/** A mihawk-design tokens.json's text → tokens, or the problems with their exact paths. */
export function readTokensText(text: string): TokensImport {
  const json = parseJson(text);
  if (!json.ok) return { ok: false, issues: [json.issue] };
  const result = TokensSchema.safeParse(json.value);
  if (result.success) return { ok: true, tokens: result.data };
  return {
    ok: false,
    issues: result.error.issues.map((issue) => ({
      code: "invalid-structure",
      path: issue.path.map((key) => (typeof key === "number" ? key : String(key))),
      message: issue.message,
    })),
  };
}

/** A path as people read it: components › edge-light › presets › default › params › width. */
export function formatPath(path: readonly (string | number)[]): string {
  return path.length === 0 ? "(whole file)" : path.join(" › ");
}

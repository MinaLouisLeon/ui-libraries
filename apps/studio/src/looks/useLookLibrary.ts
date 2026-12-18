import type { EffectRegistry, LookFile, LookIssue, Tokens } from "@mihawksolutions/core";
import { useEffect, useState } from "react";
import type { StoredLook, StudioApi, StudioFile } from "./api";
import { readLookText, readTokensText } from "./files";
import { duplicateLook, emptyLook, readLook } from "./ops";

/** A saved look as the Studio lists it: readable, or damaged with the reasons. */
export type SavedLook =
  | { id: string; savedAt: string; look: LookFile; issues?: undefined }
  | { id: string; savedAt: string; look?: undefined; issues: LookIssue[] };

export type ImportedTokens = { name: string; tokens: Tokens };

export type ImportResult =
  { ok: true; migratedFrom: number | null } | { ok: false; issues: LookIssue[] };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function toSaved(stored: StoredLook, registry: EffectRegistry): SavedLook {
  const read = readLook(stored.look, registry);
  return read.ok
    ? { id: stored.id, savedAt: stored.savedAt, look: read.look }
    : { id: stored.id, savedAt: stored.savedAt, issues: read.issues };
}

const newest = (a: SavedLook, b: SavedLook) => b.savedAt.localeCompare(a.savedAt);

const describeError = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * The open look and the saved ones. The open look is edited freely and saved on request; it
 * remembers which saved look it came from and what it looked like when opened, so the Studio
 * can show unsaved changes: edits, or an imported look that only exists in memory.
 */
export function useLookLibrary({
  api,
  registry,
  initialLook,
  onLookChange,
}: {
  api: StudioApi;
  registry: EffectRegistry;
  initialLook: LookFile | undefined;
  onLookChange: ((look: LookFile) => void) | undefined;
}) {
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<SavedLook[]>([]);
  const [current, setCurrent] = useState<LookFile>(() => initialLook ?? emptyLook());
  const [currentId, setCurrentId] = useState<string | undefined>(undefined);
  /** The open look as last saved or opened; undefined when closing it would lose it. */
  const [baseline, setBaseline] = useState<LookFile | undefined>(current);
  const [tokens, setTokens] = useState<ImportedTokens | undefined>(undefined);
  const [problem, setProblem] = useState<string | undefined>(undefined);

  const show = (look: LookFile, id: string | undefined, base: LookFile | undefined) => {
    setCurrent(look);
    setCurrentId(id);
    setBaseline(base);
    onLookChange?.(look);
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.listLooks(), api.loadTokens()])
      .then(([stored, tokensFile]) => {
        if (cancelled) return;
        const looks = stored.map((entry) => toSaved(entry, registry)).sort(newest);
        setSaved(looks);
        // Start where the user left off, unless the host gave a look to start from.
        const last = looks.find((entry) => entry.look);
        if (!initialLook && last?.look) {
          setCurrent(last.look);
          setCurrentId(last.id);
          setBaseline(last.look);
          onLookChange?.(last.look);
        }
        if (tokensFile) {
          const read = readTokensText(tokensFile.text);
          if (read.ok) setTokens({ name: tokensFile.name, tokens: read.tokens });
        }
      })
      .catch((error: unknown) => !cancelled && setProblem(describeError(error)))
      .finally(() => !cancelled && setLoaded(true));
    return () => {
      cancelled = true;
    };
    // Loads once per api; the registry and initial look only matter at the start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api]);

  const unsaved = baseline === undefined || !same(baseline, current);

  /** Runs an api call; a failure shows as the library's problem instead of being lost. */
  const attempt = async <T>(run: () => Promise<T>): Promise<T | undefined> => {
    setProblem(undefined);
    try {
      return await run();
    } catch (error) {
      setProblem(describeError(error));
      return undefined;
    }
  };

  const store = async (id: string, look: LookFile) => {
    const stored = await api.saveLook(id, look);
    const entry: SavedLook = { id, savedAt: stored.savedAt, look };
    setSaved((looks) => [entry, ...looks.filter((other) => other.id !== id)]);
    return entry;
  };

  const names = () => saved.flatMap((entry) => (entry.look ? [entry.look.name] : []));

  return {
    loaded,
    look: current,
    currentId,
    /** True when there's work to lose. */
    unsaved,
    /** Save does something: there are changes, or the look was never saved. */
    canSave: unsaved || currentId === undefined,
    saved,
    tokens,
    problem,
    /** Every edit of the open look. */
    setLook: (look: LookFile) => show(look, currentId, baseline),
    save: () =>
      attempt(async () => {
        const id = currentId ?? crypto.randomUUID();
        await store(id, current);
        setCurrentId(id);
        setBaseline(current);
      }),
    newLook: () => {
      const look = emptyLook();
      show(look, undefined, look);
    },
    open: (id: string) => {
      const entry = saved.find((other) => other.id === id);
      if (entry?.look) show(entry.look, id, entry.look);
    },
    duplicate: (id: string) =>
      attempt(async () => {
        const entry = saved.find((other) => other.id === id);
        if (entry?.look) await store(crypto.randomUUID(), duplicateLook(entry.look, names()));
      }),
    remove: (id: string) =>
      attempt(async () => {
        await api.deleteLook(id);
        setSaved((looks) => looks.filter((other) => other.id !== id));
        // The open look stays open, now as a look that isn't saved.
        if (id === currentId) {
          setCurrentId(undefined);
          setBaseline(undefined);
        }
      }),
    /** A look file's text. On success it becomes the open look, not yet saved. */
    importLook: (file: StudioFile): ImportResult => {
      const read = readLookText(file.text, registry);
      if (!read.ok) return read;
      show(read.look, undefined, undefined);
      return { ok: true, migratedFrom: read.migratedFrom };
    },
    importTokens: async (file: StudioFile): Promise<ImportResult> => {
      const read = readTokensText(file.text);
      if (!read.ok) return read;
      await attempt(() => api.saveTokens(file));
      setTokens({ name: file.name, tokens: read.tokens });
      return { ok: true, migratedFrom: null };
    },
    resetTokens: () =>
      attempt(async () => {
        await api.saveTokens(undefined);
        setTokens(undefined);
      }),
  };
}

export type LookLibrary = ReturnType<typeof useLookLibrary>;

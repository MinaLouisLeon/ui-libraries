import type { LookFile } from "@mihawksolutions/core";

/**
 * Everything the Studio needs from outside: where looks are kept and how files come in and go
 * out (concept §5.3). The Studio never touches storage, downloads or file pickers itself. The web
 * app passes `createBrowserApi()`; mihawk-design will pass one backed by its Tauri API.
 *
 * All methods are async so a file-system or network implementation fits the same shape.
 */
export type StudioApi = {
  /** Every saved look. `look` is the stored JSON as it was found: the Studio validates it. */
  listLooks(): Promise<StoredLook[]>;
  /** Saves (or replaces) a look under `id` and returns when it was saved. */
  saveLook(id: string, look: LookFile): Promise<StoredLook>;
  deleteLook(id: string): Promise<void>;
  /** The tokens file in use, if one was imported. */
  loadTokens(): Promise<StudioFile | undefined>;
  /** Keeps an imported tokens file (undefined: back to the default tokens). */
  saveTokens(file: StudioFile | undefined): Promise<void>;
  /** Gives the user a file (the web app downloads it). Without it, export is hidden. */
  exportFile?: (file: StudioFile) => Promise<void>;
  /** Asks the user for a file; undefined when they cancel. Without it, import is hidden. */
  openFile?: (kind: "look" | "tokens") => Promise<StudioFile | undefined>;
};

export type StoredLook = { id: string; savedAt: string; look: unknown };
export type StudioFile = { name: string; text: string };

/** Keeps looks in memory only: the default when no `api` is given, and handy in tests. */
export function createMemoryApi(options: Partial<StudioApi> = {}): StudioApi {
  const looks = new Map<string, StoredLook>();
  let tokens: StudioFile | undefined;
  return {
    listLooks: () => Promise.resolve(structuredClone([...looks.values()])),
    saveLook: (id, look) => {
      const stored = { id, savedAt: new Date().toISOString(), look: structuredClone(look) };
      looks.set(id, stored);
      return Promise.resolve(structuredClone(stored));
    },
    deleteLook: (id) => {
      looks.delete(id);
      return Promise.resolve();
    },
    loadTokens: () => Promise.resolve(tokens),
    saveTokens: (file) => {
      tokens = file;
      return Promise.resolve();
    },
    ...options,
  };
}

import type { LookFile } from "@mihawksolutions/core";
import type { StoredLook, StudioApi, StudioFile } from "./looks/api";

/** Storage keys carry a version, so a later change of what's stored can move old entries over. */
export const STORAGE_PREFIX = "mihawk-studio/v1/";
const LOOK_PREFIX = `${STORAGE_PREFIX}look/`;
const TOKENS_KEY = `${STORAGE_PREFIX}tokens`;

const ACCEPT = { look: ".json,application/json", tokens: ".json,application/json" } as const;

function readJson(text: string | null): unknown {
  if (text === null) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * The web app's StudioApi: looks and tokens in local storage, export as a download, import with
 * the browser's file picker. Only the standalone app uses it; inside mihawk-design the host gives
 * its own.
 */
export function createBrowserApi(
  storage: Storage = window.localStorage,
  doc: Document = document,
): StudioApi {
  return {
    listLooks() {
      const looks: StoredLook[] = [];
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (!key?.startsWith(LOOK_PREFIX)) continue;
        const entry = readJson(storage.getItem(key));
        const { savedAt, look } = (entry ?? {}) as { savedAt?: unknown; look?: unknown };
        // A damaged entry is still listed (its look fails validation), so it can be deleted.
        looks.push({
          id: key.slice(LOOK_PREFIX.length),
          savedAt: typeof savedAt === "string" ? savedAt : "",
          look,
        });
      }
      return Promise.resolve(looks);
    },
    saveLook(id: string, look: LookFile) {
      const stored = { id, savedAt: new Date().toISOString(), look };
      storage.setItem(`${LOOK_PREFIX}${id}`, JSON.stringify({ savedAt: stored.savedAt, look }));
      return Promise.resolve(stored);
    },
    deleteLook(id: string) {
      storage.removeItem(`${LOOK_PREFIX}${id}`);
      return Promise.resolve();
    },
    loadTokens() {
      const file = readJson(storage.getItem(TOKENS_KEY)) as Partial<StudioFile> | undefined;
      return Promise.resolve(
        typeof file?.name === "string" && typeof file.text === "string"
          ? { name: file.name, text: file.text }
          : undefined,
      );
    },
    saveTokens(file: StudioFile | undefined) {
      if (file) storage.setItem(TOKENS_KEY, JSON.stringify(file));
      else storage.removeItem(TOKENS_KEY);
      return Promise.resolve();
    },
    exportFile({ name, text }: StudioFile) {
      const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      const link = doc.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      return Promise.resolve();
    },
    openFile(kind: "look" | "tokens") {
      return new Promise<StudioFile | undefined>((resolve, reject) => {
        const input = doc.createElement("input");
        input.type = "file";
        input.accept = ACCEPT[kind];
        input.addEventListener("cancel", () => resolve(undefined));
        input.addEventListener("change", () => {
          const file = input.files?.[0];
          if (!file) return resolve(undefined);
          file.text().then((text) => resolve({ name: file.name, text }), reject);
        });
        input.click();
      });
    },
  };
}

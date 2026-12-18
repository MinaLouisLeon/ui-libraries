import type { LookFile, LookIssue, Tokens } from "@mihawksolutions/core";
import { resolveColor } from "@mihawksolutions/core";
import { useState } from "react";
import type { StudioApi } from "./api";
import { formatPath, lookFileName, lookFileText } from "./files";
import { renameLook } from "./ops";
import type { ImportResult, LookLibrary } from "./useLookLibrary";

const button =
  "ms:rounded ms:border ms:border-neutral-300 ms:bg-white ms:px-2.5 ms:py-1 ms:text-[12px] ms:text-neutral-800 ms:hover:bg-neutral-50";
const primary =
  "ms:rounded ms:border ms:border-blue-700 ms:bg-blue-600 ms:px-2.5 ms:py-1 ms:text-[12px] ms:text-white ms:hover:bg-blue-700 ms:disabled:opacity-50";
const danger =
  "ms:rounded ms:border ms:border-red-300 ms:bg-white ms:px-2.5 ms:py-1 ms:text-[12px] ms:text-red-700 ms:hover:bg-red-50";
const section =
  "ms:flex ms:flex-col ms:gap-3 ms:rounded-lg ms:border ms:border-neutral-200 ms:bg-white ms:p-4";
const heading = "ms:m-0 ms:text-[13px] ms:font-semibold ms:text-neutral-900";

/** How many effects a look changes from their defaults. */
const changedEffects = (look: LookFile) =>
  Object.values(look.components).filter((component) =>
    Object.values(component.presets ?? {}).some((preset) => Object.keys(preset.params).length > 0),
  ).length;

function savedAtLabel(savedAt: string) {
  const date = new Date(savedAt);
  return Number.isNaN(date.getTime()) ? "unknown time" : date.toLocaleString();
}

/** Problems with a file, each with its exact place in it. */
function Issues({ title, issues }: { title: string; issues: readonly LookIssue[] }) {
  return (
    <div role="alert" className="ms:rounded ms:border ms:border-red-200 ms:bg-red-50 ms:p-3">
      <p className="ms:m-0 ms:text-[12px] ms:font-semibold ms:text-red-800">{title}</p>
      <ul className="ms:m-0 ms:mt-1 ms:flex ms:list-none ms:flex-col ms:gap-0.5 ms:p-0">
        {issues.map((issue, index) => (
          <li key={index} className="ms:text-[12px] ms:text-red-800">
            <code className="ms:font-mono ms:text-[11px]">{formatPath(issue.path)}</code>:{" "}
            {issue.message}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A button that asks once more before doing something that loses work. */
function ConfirmButton({
  label,
  confirm,
  needed,
  onConfirm,
  className,
}: {
  label: string;
  confirm: string;
  needed: boolean;
  onConfirm: () => void;
  className: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        className={className}
        onClick={() => (needed ? setAsking(true) : onConfirm())}
      >
        {label}
      </button>
    );
  }
  return (
    <span className="ms:flex ms:items-center ms:gap-1">
      <button
        type="button"
        className={danger}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirm}
      </button>
      <button type="button" className={button} onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}

function NameField({ look, onRename }: { look: LookFile; onRename: (look: LookFile) => void }) {
  const [draft, setDraft] = useState<string | undefined>(undefined);
  const empty = draft !== undefined && draft.trim() === "";
  const commit = () => {
    if (draft !== undefined && !empty && draft.trim() !== look.name) {
      onRename(renameLook(look, draft));
    }
    setDraft(undefined);
  };
  return (
    <label className="ms:flex ms:flex-col ms:gap-1 ms:text-[12px] ms:text-neutral-600">
      Name
      <input
        value={draft ?? look.name}
        aria-invalid={empty}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") setDraft(undefined);
        }}
        className="ms:w-72 ms:rounded ms:border ms:border-neutral-300 ms:px-2 ms:py-1 ms:text-[13px] ms:text-neutral-900"
      />
      {empty && (
        <span role="alert" className="ms:text-red-700">
          A look needs a name.
        </span>
      )}
    </label>
  );
}

function TokenSwatches({ tokens }: { tokens: Tokens }) {
  return (
    <ul
      aria-label="Colour tokens"
      className="ms:m-0 ms:flex ms:list-none ms:flex-wrap ms:gap-1.5 ms:p-0"
    >
      {Object.keys(tokens.color).map((name) => (
        <li
          key={name}
          title={`$color.${name}`}
          className="ms:flex ms:items-center ms:gap-1 ms:rounded ms:border ms:border-neutral-200 ms:px-1.5 ms:py-0.5 ms:text-[11px] ms:text-neutral-700"
        >
          <span
            className="ms:h-3 ms:w-3 ms:rounded-sm ms:border ms:border-black/10"
            style={{ background: resolveColor(`$color.${name}`, tokens, "light") }}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

export type LooksScreenProps = {
  library: LookLibrary;
  api: StudioApi;
  /** The tokens in use: the imported ones, or the Studio's default. */
  tokens: Tokens;
};

/** Saved looks, the open look's file actions, and the tokens the previews use. */
export function LooksScreen({ library, api, tokens }: LooksScreenProps) {
  const { look, unsaved } = library;
  const [lookImport, setLookImport] = useState<(ImportResult & { name: string }) | undefined>();
  const [tokensImport, setTokensImport] = useState<(ImportResult & { name: string }) | undefined>();
  const { exportFile, openFile } = api;

  const exportLook = (toExport: LookFile) =>
    void exportFile?.({ name: lookFileName(toExport), text: lookFileText(toExport) });

  const importLook = async () => {
    const file = await openFile?.("look");
    if (file) setLookImport({ ...library.importLook(file), name: file.name });
  };
  const importTokens = async () => {
    const file = await openFile?.("tokens");
    if (file) setTokensImport({ ...(await library.importTokens(file)), name: file.name });
  };

  return (
    <div className="ms:flex ms:min-h-0 ms:flex-1 ms:flex-col ms:gap-4 ms:overflow-y-auto ms:bg-neutral-100 ms:p-6">
      {library.problem && (
        <p role="alert" className="ms:m-0 ms:text-[12px] ms:text-red-700">
          {library.problem}
        </p>
      )}

      <section aria-label="Open look" className={section}>
        <div className="ms:flex ms:items-center ms:gap-2">
          <h2 className={heading}>Open look</h2>
          <span className="ms:text-[12px] ms:text-neutral-500">
            {unsaved ? "Unsaved changes" : library.currentId ? "Saved" : "Not saved yet"}
          </span>
        </div>
        <NameField key={look.name} look={look} onRename={library.setLook} />
        <p className="ms:m-0 ms:text-[12px] ms:text-neutral-500">
          {changedEffects(look) === 0
            ? "Every effect on its defaults."
            : `Changes ${changedEffects(look)} effect${changedEffects(look) === 1 ? "" : "s"} from the defaults.`}
        </p>
        <div className="ms:flex ms:flex-wrap ms:gap-2">
          <button
            type="button"
            className={primary}
            disabled={!library.canSave}
            onClick={() => void library.save()}
          >
            Save
          </button>
          {exportFile && (
            <button type="button" className={button} onClick={() => exportLook(look)}>
              Export…
            </button>
          )}
          {openFile && (
            <ConfirmButton
              label="Import look…"
              confirm="Discard changes and import"
              needed={unsaved}
              onConfirm={() => void importLook()}
              className={button}
            />
          )}
          <ConfirmButton
            label="New look"
            confirm="Discard changes"
            needed={unsaved}
            onConfirm={library.newLook}
            className={button}
          />
        </div>
        {lookImport?.ok === false && (
          <Issues
            title={`“${lookImport.name}” can't be used as a look:`}
            issues={lookImport.issues}
          />
        )}
        {lookImport?.ok && (
          <p role="status" className="ms:m-0 ms:text-[12px] ms:text-green-800">
            Imported “{lookImport.name}”
            {lookImport.migratedFrom !== null &&
              ` (updated from format version ${lookImport.migratedFrom})`}
            . Save to keep it.
          </p>
        )}
      </section>

      <section aria-label="Saved looks" className={section}>
        <h2 className={heading}>Saved looks</h2>
        {library.saved.length === 0 ? (
          <p className="ms:m-0 ms:text-[12px] ms:text-neutral-500">No saved looks yet.</p>
        ) : (
          <ul className="ms:m-0 ms:flex ms:list-none ms:flex-col ms:divide-y ms:divide-neutral-200 ms:p-0">
            {library.saved.map((entry) => {
              const isOpen = entry.id === library.currentId;
              return (
                <li
                  key={entry.id}
                  aria-label={entry.look?.name ?? "Damaged look"}
                  className="ms:flex ms:flex-wrap ms:items-center ms:gap-2 ms:py-2"
                >
                  <div className="ms:mr-auto ms:flex ms:flex-col">
                    <span className="ms:text-[13px] ms:font-medium ms:text-neutral-900">
                      {entry.look?.name ?? "Damaged look"}
                      {isOpen && (
                        <span className="ms:ml-2 ms:rounded ms:bg-blue-50 ms:px-1.5 ms:py-0.5 ms:text-[11px] ms:font-normal ms:text-blue-800">
                          open
                        </span>
                      )}
                    </span>
                    <span className="ms:text-[11px] ms:text-neutral-500">
                      Saved {savedAtLabel(entry.savedAt)}
                    </span>
                  </div>
                  {entry.look ? (
                    <>
                      {!isOpen && (
                        <ConfirmButton
                          label="Open"
                          confirm="Discard changes and open"
                          needed={unsaved}
                          onConfirm={() => library.open(entry.id)}
                          className={button}
                        />
                      )}
                      <button
                        type="button"
                        className={button}
                        onClick={() => void library.duplicate(entry.id)}
                      >
                        Duplicate
                      </button>
                      {exportFile && (
                        <button
                          type="button"
                          className={button}
                          onClick={() => entry.look && exportLook(entry.look)}
                        >
                          Export…
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="ms:basis-full">
                      <Issues title="This saved look can't be read:" issues={entry.issues} />
                    </div>
                  )}
                  <ConfirmButton
                    label="Delete"
                    confirm="Delete for good"
                    needed
                    onConfirm={() => void library.remove(entry.id)}
                    className={danger}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="Tokens" className={section}>
        <div className="ms:flex ms:items-center ms:gap-2">
          <h2 className={heading}>Tokens</h2>
          <span className="ms:text-[12px] ms:text-neutral-500">
            {library.tokens
              ? `From “${library.tokens.name}”`
              : "Default (mihawk-design Desktop / Web kit)"}
          </span>
        </div>
        <p className="ms:m-0 ms:max-w-2xl ms:text-[12px] ms:text-neutral-500">
          Import a mihawk-design tokens.json to preview looks with a project's colours. Tokens are
          kept apart from looks: a look refers to tokens by name ($color.primary), so the same look
          works with any project's tokens.
        </p>
        <TokenSwatches tokens={tokens} />
        <div className="ms:flex ms:gap-2">
          {openFile && (
            <button type="button" className={button} onClick={() => void importTokens()}>
              Import tokens.json…
            </button>
          )}
          {library.tokens && (
            <button
              type="button"
              className={button}
              onClick={() => {
                setTokensImport(undefined);
                void library.resetTokens();
              }}
            >
              Use default tokens
            </button>
          )}
        </div>
        {tokensImport?.ok === false && (
          <Issues
            title={`“${tokensImport.name}” can't be used as tokens:`}
            issues={tokensImport.issues}
          />
        )}
      </section>
    </div>
  );
}

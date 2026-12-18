# Releasing the packages

The three packages are published together, with the same version: `@mihawksolutions/core`,
`@mihawksolutions/react` and `@mihawksolutions/native`. Nothing is published automatically.

## Before the first release (once)

- Create the `mihawksolutions` organisation on npmjs.com, so the scope is held.
- `npm login` with an account in that organisation (`npm whoami` to check).

## Each release

1. On `main`, with everything merged: set the same `version` in the three `package.json` files
   and move each `CHANGELOG.md`'s "Unreleased" entries under the new version.
2. Run the checks: `bun run lint`, `bun run typecheck`, `bun run test`, `bun run test:browser`.
3. `bun run pack:packages` builds each package (`dist/`) and packs it into `.packs/`. Look
   inside a tarball before publishing: no `workspace:` left in its `package.json`, and only
   `dist`, `src` (without tests), the README, CHANGELOG and LICENSE.
4. Publish in order, core first (the others depend on it), from each package folder:
   `bun publish` (it builds again first, through `prepublishOnly`, and turns `workspace:^`
   into the real version). Add `--dry-run` to see what would be sent.
5. Tag the release: `git tag v0.1.0 && git push origin v0.1.0`.

## How the repo reads the packages

Inside this repo nothing needs building: each package's `exports` has a `mihawk-source`
condition pointing at its `src`, which TypeScript (`customConditions`), Vite and Vitest
(`resolve.conditions`) and Metro (`unstable_conditionNames`) use. Published users get `dist`.

## The Studio on Vercel

`vercel.json` builds the standalone Studio from the repo root (Bun workspace install, then the
Studio's build) and serves `apps/studio/dist`. Connect the GitHub repository in Vercel and keep
the root directory as the repository root. Looks are saved in each visitor's own browser.

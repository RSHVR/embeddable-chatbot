# Contributing

## Requirements

- Node `^24.22.0 || >=26.9.0`. `@sveltejs/package` 4 needs this range.
- pnpm 11. The `packageManager` field in `package.json` gives the exact version.

## Install

```sh
pnpm install
```

## Checks

Before each commit, run these commands. All of them must pass.

```sh
pnpm check    # types
pnpm test     # tests
pnpm lint     # Prettier and ESLint
```

`pnpm format` corrects the formatting.

To build a SvelteKit 2 host against the packed library, run `tests/hosts/kit2/run.sh`.

## Tests first

1. Write a test for the change.
2. Run the test and make sure that it fails.
3. Write the code until the test passes.

## The core import boundary

Files in `src/lib/server/core/` can import only these:

- `@anthropic-ai/sdk`
- `zod`
- relative paths that stay in `core/`

The core must run on Workers and on Node, so Node built-in modules are not permitted.

No file in `src/lib/` can import `#lib` or `$lib`, because the published package does not ship `src/lib`.

ESLint enforces the two rules, and `tests/lint-boundary.test.ts` tests them.

## Commits

Write the subject as `type: summary`, for example `fix: retry a failed request`.
Use one of these types: `feat`, `fix`, `docs`, `test`, `style`, `chore`, `ci`.

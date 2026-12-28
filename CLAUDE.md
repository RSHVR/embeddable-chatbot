# embeddable-chatbot

A Svelte component library: a Claude chatbot that a site embeds, with its server handler.

## Commands

- `pnpm check`, `pnpm test`, `pnpm lint`: run all three before each commit. You can run them at the same time.
- `pnpm format`: correct the formatting.
- `pnpm package`: build the library into `dist/`. `pnpm exec publint --strict` examines the package.
- `ANTHROPIC_API_KEY=dummy pnpm build`: build the demo.
- `tests/hosts/kit2/run.sh`: build a SvelteKit 2 host against the packed library.

## Layout

- `src/lib/components/`: Svelte components, exported from `src/lib/index.ts`.
- `src/lib/server/`: the server entry, `embeddable-chatbot/server`.
- `src/routes/`: the demo app.
- `tests/`: Vitest tests. `tests/hosts/` holds separate host projects.

## Rules

- Write the test first and see it fail.
- `src/lib/server/core/**` imports only `@anthropic-ai/sdk`, `zod` and relative paths inside `core/`.
- In `src/lib`, use relative imports only. The published package does not ship `src/lib`.
- Server code uses web-standard APIs only.

## Spec and plan

- `docs/superpowers/specs/2026-10-11-v1-design.md`
- `docs/superpowers/plans/2026-12-27-launch.md`

## Gotchas

- 2026-12-27: pnpm 11 reads `allowBuilds` only from `pnpm-workspace.yaml`.
- 2026-12-27: SvelteKit 3 has no `$lib` and refuses `svelte.config.js`.
- 2026-12-27: `@sveltejs/package` 4 writes to `dist/src` and `dist/types`, and needs Node `^24.22 || >=26.9`.

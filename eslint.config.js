import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { defineConfig, globalIgnores } from 'eslint/config';
import ts from 'typescript-eslint';

/**
 * Bans every specifier that matches `source`, in static and dynamic imports and re-exports.
 *
 * @param {string} source
 * @param {string} message
 * @returns {import('eslint').Linter.RulesRecord}
 */
function banImports(source, message) {
	// esquery ends a regex at the first "/", so write it as an escape.
	const pattern = `/${source.replaceAll('/', '\\u002F')}/`;
	const dynamic = [
		`ImportExpression[source.value=${pattern}]`,
		`TSImportType[source.value=${pattern}]`,
		// A computed specifier cannot be checked.
		"ImportExpression:not([source.type='Literal'])"
	];
	return {
		'no-restricted-imports': ['error', { patterns: [{ regex: source, message }] }],
		'no-restricted-syntax': ['error', ...dynamic.map((selector) => ({ selector, message }))]
	};
}

/**
 * The core may import `@anthropic-ai/sdk`, `zod` and relative paths that stay in core/.
 * `depth` is the number of folders between core/ and the file, so also the number of
 * "../" that a relative path can use.
 *
 * @param {number} depth
 */
function coreBoundary(depth) {
	// A path segment that is not "." or "..".
	const name = String.raw`(?!\.{1,2}(?:/|$))[^/]+`;
	const parents = depth ? String.raw`|(?:\./)?(?:\.\./){1,${depth}}` : '';
	const packages = String.raw`(?:@anthropic-ai/sdk|zod)(?:/${name})*`;
	const relative = String.raw`(?:\./${parents})(?:${name}(?:/|$))*`;
	return {
		files: [`src/lib/server/core/${depth ? '*/'.repeat(depth) + '*' : '**'}`],
		rules: banImports(
			`^(?!(?:${packages}|${relative})$)`,
			'Core imports only @anthropic-ai/sdk, zod and relative paths inside core/.'
		)
	};
}

export default defineConfig(
	globalIgnores(['docs/', 'dist/', 'static/', 'build/', '.svelte-kit/', 'tests/hosts/']),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } }
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: { parserOptions: { parser: ts.parser } }
	},
	{
		files: ['src/lib/**'],
		rules: banImports(
			String.raw`^[#$]lib(?:/|$)`,
			'Use a relative path. The published package does not ship src/lib.'
		)
	},
	// Later entries win. A file deeper than these gets the depth 0 rule, which is the strictest.
	...[0, 1, 2, 3].map(coreBoundary)
);

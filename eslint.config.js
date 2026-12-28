import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { defineConfig, globalIgnores } from 'eslint/config';
import ts from 'typescript-eslint';

/** An esquery regex literal. esquery ends one at the first "/", so write it as an escape. */
const toPattern = (/** @type {string} */ source) => `/${source.replaceAll('/', '\\u002F')}/`;

/**
 * Bans every specifier that matches `source`, in static and dynamic imports and re-exports.
 *
 * @param {string} source
 * @param {string} message
 * @param {{ selector: string, message: string }[]} [others] more `no-restricted-syntax` entries
 * @returns {import('eslint').Linter.RulesRecord}
 */
function banImports(source, message, others = []) {
	const pattern = toPattern(source);
	const dynamic = [
		`ImportExpression[source.value=${pattern}]`,
		`TSImportType[source.value=${pattern}]`,
		// A computed specifier cannot be checked.
		"ImportExpression:not([source.type='Literal'])"
	];
	return {
		'no-restricted-imports': ['error', { patterns: [{ regex: source, message }] }],
		'no-restricted-syntax': [
			'error',
			...dynamic.map((selector) => ({ selector, message })),
			...others
		]
	};
}

/**
 * Ways to reach a module that are not an import, so the core cannot use them.
 *
 * @param {string} source the banned specifiers
 */
function coreLoaders(source) {
	const fromFile = "NewExpression[callee.name='URL'][arguments.1.object.type='MetaProperty']";
	const url = 'In core, new URL() with import.meta.url takes only a string path inside core/.';
	const builtin = 'Core runs on Workers, so it cannot load Node built-in modules.';
	return [
		{ selector: "MemberExpression[property.name='getBuiltinModule']", message: builtin },
		{ selector: "MemberExpression[property.value='getBuiltinModule']", message: builtin },
		{ selector: "ObjectPattern > Property[key.name='getBuiltinModule']", message: builtin },
		{
			selector: "MemberExpression[object.type='MetaProperty'][property.name='glob']",
			message: 'Core runs without Vite, so it cannot use import.meta.glob.'
		},
		{ selector: `${fromFile}[arguments.0.value=${toPattern(source)}]`, message: url },
		{ selector: `${fromFile}:not([arguments.0.type='Literal'])`, message: url }
	];
}

/**
 * The core may import `@anthropic-ai/sdk`, `zod` and relative paths that stay in core/.
 * `depth` is the number of folders between core/ and the file, so also the number of
 * "../" that a relative path can use.
 *
 * @param {number} depth
 */
function coreBoundary(depth) {
	// A path segment that is not "." or "..". "%" and "\" can spell ".." in another way.
	const name = String.raw`(?!\.{1,2}(?:/|$))[^/%\\]+`;
	const parents = depth ? String.raw`|(?:\./)?(?:\.\./){1,${depth}}` : '';
	const packages = String.raw`(?:@anthropic-ai/sdk|zod)(?:/${name})*`;
	const relative = String.raw`(?:\./${parents})(?:${name}(?:/|$))*`;
	const banned = `^(?!(?:${packages}|${relative})$)`;
	const message =
		'Core imports only @anthropic-ai/sdk, zod and relative paths inside core/. ' +
		'A file 4 or more folders below core/ cannot use "../".';
	/** @type {import('eslint').Linter.RulesRecord} */
	const rules = {
		...banImports(banned, message, coreLoaders(banned)),
		'@typescript-eslint/triple-slash-reference': ['error', { path: 'never', types: 'never' }]
	};
	return { files: [`src/lib/server/core/${depth ? '*/'.repeat(depth) + '*' : '**'}`], rules };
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

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();
const BOUNDARY_RULES = [
	'no-restricted-imports',
	'no-restricted-syntax',
	'@typescript-eslint/no-require-imports',
	'@typescript-eslint/triple-slash-reference'
];

async function boundaryErrors(code: string, filePath = 'src/lib/server/core/probe.ts') {
	const [result] = await eslint.lintText(`${code}\n`, { filePath });
	const fatal = result.messages.filter((message) => message.fatal);
	expect(fatal).toEqual([]);
	return result.messages.filter((message) => BOUNDARY_RULES.includes(message.ruleId ?? ''));
}

describe('core import boundary', () => {
	it.each([
		"import 'hono';",
		"await import('hono');",
		"import 'node:fs';",
		"import '../../adapters/memory/index.ts';",
		"import '#lib/x.ts';",
		"import '$lib/x.ts';",
		"export * from 'hono';",
		"export { x } from '../../client/x.ts';",
		"await import('../../components/x.ts');",
		"import './../../adapters/x.ts';",
		"import '../..';",
		"import 'zod-lookalike';",
		'await import(`hono`);',
		'await import(name);',
		"let x: import('hono').Hono;",
		"process.getBuiltinModule('node:fs');",
		"globalThis.process['getBuiltinModule']('node:fs');",
		'const { getBuiltinModule } = process;',
		"import.meta.glob('../../adapters/*.ts');",
		"new URL('../../adapters/x.ts', import.meta.url);",
		'new URL(name, import.meta.url);',
		'/// <reference types="node" />',
		'/// <reference path="../../adapters/x.d.ts" />',
		"import './%2e%2e/%2e%2e/adapters/x.ts';",
		"await import('./%2E%2E/x.ts');",
		"import './..\\\\..\\\\adapters\\\\x.ts';",
		"require('hono');",
		"import x = require('hono');"
	])('rejects %s', async (code) => {
		expect(await boundaryErrors(code)).not.toEqual([]);
	});

	it.each([
		"import '@anthropic-ai/sdk';",
		"import '@anthropic-ai/sdk/resources/messages';",
		"import 'zod';",
		"import 'zod/v4';",
		"import './types.ts';",
		"await import('./types.ts');",
		"export * from './types.ts';",
		"await import('@anthropic-ai/sdk');",
		"new URL('./data.json', import.meta.url);",
		"new URL('/v1/messages', 'https://api.anthropic.com');"
	])('accepts %s', async (code) => {
		expect(await boundaryErrors(code)).toEqual([]);
	});

	it.each([
		['probe.js', "import 'hono';"],
		['probe.js', "require('hono');"],
		['probe.svelte', "<script>\n\timport 'hono';\n</script>"],
		['probe.svelte', "<script>\n\tawait import('node:fs');\n</script>"],
		['probe.svelte', '<script lang="ts">\n\trequire(\'hono\');\n</script>']
	])('rejects an import in %s: %s', async (name, code) => {
		expect(await boundaryErrors(code, `src/lib/server/core/${name}`)).not.toEqual([]);
	});

	it('accepts a parent path that stays inside core', async () => {
		const filePath = 'src/lib/server/core/tools/probe.ts';
		expect(await boundaryErrors("import '../types.ts';", filePath)).toEqual([]);
		expect(await boundaryErrors("import '../../adapters/x.ts';", filePath)).not.toEqual([]);
	});

	it.each(["import '#lib/x.ts';", "import '$lib/x.ts';", "await import('#lib');"])(
		'rejects %s anywhere in src/lib',
		async (code) => {
			expect(await boundaryErrors(code, 'src/lib/client/probe.ts')).not.toEqual([]);
		}
	);

	it('lets the rest of src/lib import packages', async () => {
		expect(await boundaryErrors("import 'hono';", 'src/lib/client/probe.ts')).toEqual([]);
	});
});

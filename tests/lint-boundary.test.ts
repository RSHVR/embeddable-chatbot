import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint();
const BOUNDARY_RULES = ['no-restricted-imports', 'no-restricted-syntax'];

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
		"let x: import('hono').Hono;"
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
		"await import('@anthropic-ai/sdk');"
	])('accepts %s', async (code) => {
		expect(await boundaryErrors(code)).toEqual([]);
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

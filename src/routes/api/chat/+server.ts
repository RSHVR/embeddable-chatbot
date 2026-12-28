import type { RequestHandler } from './$types';
import { createChatHandler } from '#lib/server/index.ts';
import { SYSTEM_PROMPT, MODEL } from '#lib/server/chat-context.ts';
import { ANTHROPIC_API_KEY } from '$app/env/private';

const handler = createChatHandler({
	apiKey: ANTHROPIC_API_KEY,
	systemPrompt: SYSTEM_PROMPT,
	model: MODEL
});

export const POST: RequestHandler = async ({ request }) => {
	return handler(request);
};

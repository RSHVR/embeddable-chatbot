import { createChatHandler } from 'embeddable-chatbot/server';

// The build does not call the API, so the fixture needs no real key.
const handle = createChatHandler({ apiKey: 'dummy' });

/** @type {import('@sveltejs/kit').RequestHandler} */
export const POST = ({ request }) => handle(request);

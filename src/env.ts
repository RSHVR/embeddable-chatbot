import { defineEnvVars } from '@sveltejs/kit/env';

/** Accepts a missing value, so the demo builds without SMS or persistence configured. */
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
	ANTHROPIC_API_KEY: {},
	TWILIO_AUTH_TOKEN: { schema: optional },
	OWNER_PHONE_NUMBER: { schema: optional },
	SUPABASE_URL: { schema: optional },
	SUPABASE_SECRET_KEY: { schema: optional }
});

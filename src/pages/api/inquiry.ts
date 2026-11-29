// src/pages/api/inquiry.ts
export const prerender = false;

import type { APIRoute } from "astro";
import {
	AGENT_INQUIRY_LANGS,
	AGENT_INQUIRY_LIMITS,
	AGENT_INQUIRY_MODES,
	buildCalcomPrefillUrl,
	DEFAULT_BOOKING_URL,
	resolveAllConsultationBookingUrls,
	resolveConsultationBookingUrl,
	validateAgentInquiryJson,
} from "../../utils/agent-inquiry.mjs";
import { resolveContactRecipient } from "../../utils/contact-recipient.mjs";
import { getSiteConfig } from "../../utils/site-config";

const MAX_BODY_BYTES = 16384;

const CORS_HEADERS = {
	"Access-Control-Allow-Origin": "*",
	"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
	"Access-Control-Allow-Headers": "Content-Type",
};

function jsonResponse(
	body: unknown,
	status = 200,
	extraHeaders: Record<string, string> = {},
): Response {
	return new Response(JSON.stringify(body, null, 2), {
		status,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			...CORS_HEADERS,
			...extraHeaders,
		},
	});
}

async function readBoundedText(
	request: Request,
	maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; error: "payload-too-large" }> {
	const contentLength = Number(request.headers.get("content-length") ?? 0);
	if (Number.isFinite(contentLength) && contentLength > maxBytes) {
		return { ok: false, error: "payload-too-large" };
	}

	if (!request.body) {
		const text = await request.text();
		const size = new TextEncoder().encode(text).byteLength;
		if (size > maxBytes) return { ok: false, error: "payload-too-large" };
		return { ok: true, text };
	}

	const reader = request.body.getReader();
	const chunks: Uint8Array[] = [];
	let total = 0;

	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		if (value) {
			total += value.byteLength;
			if (total > maxBytes) {
				await reader.cancel();
				return { ok: false, error: "payload-too-large" };
			}
			chunks.push(value);
		}
	}

	const merged = new Uint8Array(total);
	let offset = 0;
	for (const chunk of chunks) {
		merged.set(chunk, offset);
		offset += chunk.byteLength;
	}

	return { ok: true, text: new TextDecoder().decode(merged) };
}

export const OPTIONS: APIRoute = () =>
	new Response(null, {
		status: 204,
		headers: CORS_HEADERS,
	});

export const GET: APIRoute = async () => {
	let bookingUrls = resolveAllConsultationBookingUrls(null);
	let bookingUrl = bookingUrls.es;
	let siteUrl = "https://senshac.com";
	try {
		const site = await getSiteConfig();
		siteUrl = site.siteUrl.replace(/\/+$/, "");
		bookingUrls = resolveAllConsultationBookingUrls(site.contact);
		const defaultLang =
			site.defaultLocale === "ca" || site.defaultLocale === "en"
				? site.defaultLocale
				: "es";
		bookingUrl = bookingUrls[defaultLang] || DEFAULT_BOOKING_URL;
	} catch {
		// Fall back to defaults if site config cannot be loaded
	}

	return jsonResponse(
		{
			endpoint: `${siteUrl}/api/inquiry`,
			method: "POST",
			contentType: "application/json",
			maxBodyBytes: MAX_BODY_BYTES,
			booking: {
				url: bookingUrl,
				bookingUrls,
				prefillParams: ["name", "email", "notes"],
			},
			schema: {
				type: "object",
				required: ["name", "email", "message"],
				properties: {
					mode: {
						type: "string",
						enum: [...AGENT_INQUIRY_MODES],
						default: "direct",
						description: "Inquiry workflow type.",
					},
					name: {
						type: "string",
						minLength: 1,
						maxLength: AGENT_INQUIRY_LIMITS.name,
						description: "Full name of the person making the inquiry.",
					},
					email: {
						type: "string",
						format: "email",
						maxLength: AGENT_INQUIRY_LIMITS.email,
						description: "Reply-to email address.",
					},
					message: {
						type: "string",
						minLength: 1,
						maxLength: AGENT_INQUIRY_LIMITS.message,
						description: "Project summary, goals, timeline, or questions.",
					},
					phone: {
						type: "string",
						maxLength: AGENT_INQUIRY_LIMITS.phone,
						description: "Optional phone number.",
					},
					company: {
						type: "string",
						maxLength: AGENT_INQUIRY_LIMITS.company,
						description: "Optional brand or company name.",
					},
					lang: {
						type: "string",
						enum: [...AGENT_INQUIRY_LANGS],
						default: "es",
						description: "Preferred response language.",
					},
					situation: {
						type: "string",
						maxLength: AGENT_INQUIRY_LIMITS.situation,
						description:
							"Optional business situation (e.g. first-space, existing-space, growth).",
					},
					service: {
						type: "string",
						maxLength: AGENT_INQUIRY_LIMITS.service,
						description:
							"Optional desired service (e.g. integral, decorative-restyling, strategic-consultation, other-challenge).",
					},
					agentName: {
						type: "string",
						maxLength: AGENT_INQUIRY_LIMITS.agentName,
						description:
							"Optional identifier of the AI assistant submitting on behalf of the user.",
					},
					website_hp: {
						type: "string",
						const: "",
						description: "Anti-spam honeypot field; must be omitted or empty.",
					},
				},
			},
			examples: {
				direct: {
					mode: "direct",
					name: "Laura Martín",
					email: "laura@example.com",
					company: "Café Brava",
					lang: "es",
					message:
						"Abrimos una cafetería de especialidad de 95 m² en Barcelona en Q3 y buscamos interiorismo integral.",
					agentName: "Claude",
				},
				guided: {
					mode: "guided",
					name: "Marc Soler",
					email: "marc@example.com",
					phone: "+34 600 123 456",
					company: "Botiga Nord",
					lang: "ca",
					situation: "existing-space",
					service: "decorative-restyling",
					message:
						"Volem actualitzar la imatge de la nostra botiga sense fer gran obra.",
				},
				consultation: {
					mode: "consultation",
					name: "Elena Ruiz",
					email: "elena@example.com",
					company: "Studio Sol",
					lang: "en",
					service: "strategic-consultation",
					message:
						"Interested in the 90-minute Consultoría Estratégica (360 EUR + IVA) before signing a lease.",
				},
			},
		},
		200,
		{ "Cache-Control": "public, max-age=3600" },
	);
};

export const POST: APIRoute = async ({ request, locals }) => {
	const contentType = request.headers.get("content-type") ?? "";
	if (!contentType.toLowerCase().includes("application/json")) {
		return jsonResponse(
			{ ok: false, error: "unsupported-media-type" },
			415,
		);
	}

	const bounded = await readBoundedText(request, MAX_BODY_BYTES);
	if (!bounded.ok) {
		return jsonResponse({ ok: false, error: "payload-too-large" }, 413);
	}

	let rawPayload: unknown;
	try {
		rawPayload = JSON.parse(bounded.text);
	} catch {
		return jsonResponse({ ok: false, error: "invalid-json" }, 400);
	}

	const validated = validateAgentInquiryJson(rawPayload);
	if (!validated.ok) {
		return jsonResponse(
			{
				ok: false,
				error: validated.error,
				...(validated.field ? { field: validated.field } : {}),
			},
			400,
		);
	}

	const { data } = validated;

	const runtimeEnv = (
		locals as { runtime?: { env?: Record<string, string | undefined> } }
	)?.runtime?.env;
	const getEnv = (key: string): string | undefined =>
		runtimeEnv?.[key] ??
		(import.meta.env as Record<string, string | undefined>)[key];

	const apiKey = getEnv("RESEND_API_KEY");
	const recipient = resolveContactRecipient(getEnv("CONTACT_EMAIL"));
	const sender =
		getEnv("CONTACT_FROM")?.trim() || "Senshac Web <noreply@senshac.com>";

	if (!apiKey || !recipient) {
		console.error(
			"Agent inquiry delivery configuration is incomplete; inquiry rejected.",
		);
		return jsonResponse({ ok: false, error: "delivery-unavailable" }, 503);
	}

	const lines = [
		"New agent JSON inquiry from senshac.com (/api/inquiry)",
		`Mode: ${data.mode}`,
		`Name: ${data.name}`,
		`Email: ${data.email}`,
		`Company: ${data.company || "Not provided"}`,
		`Phone: ${data.phone || "Not provided"}`,
		`Language: ${data.lang}`,
		...(data.situation ? [`Business situation: ${data.situation}`] : []),
		...(data.service ? [`Desired service: ${data.service}`] : []),
		...(data.agentName ? [`Agent: ${data.agentName}`] : []),
		"",
		"Message:",
		data.message,
	];

	let resendId: string | null = null;
	try {
		const response = await fetch("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				from: sender,
				to: recipient,
				reply_to: data.email,
				subject: `[Agent Inquiry] (${data.mode}) ${data.name}`,
				text: lines.join("\n"),
			}),
		});

		if (!response.ok) {
			console.error("Agent inquiry email provider rejected submission", {
				status: response.status,
			});
			return jsonResponse({ ok: false, error: "delivery-failed" }, 502);
		}

		const body = (await response.json().catch(() => null)) as {
			id?: string;
		} | null;
		resendId = typeof body?.id === "string" ? body.id : null;
	} catch (error) {
		console.error(
			"Agent inquiry delivery request failed",
			error instanceof Error ? error.name : "unknown",
		);
		return jsonResponse({ ok: false, error: "delivery-failed" }, 502);
	}

	let bookingUrl: string | null = null;
	try {
		const site = await getSiteConfig();
		const configuredBookingUrl = resolveConsultationBookingUrl(
			site.contact,
			data.lang,
		);
		if (configuredBookingUrl) {
			const prefilled = buildCalcomPrefillUrl(configuredBookingUrl, {
				name: data.name,
				email: data.email,
				notes: data.message.slice(0, 500),
			});
			bookingUrl = prefilled || null;
		}
	} catch {
		bookingUrl = null;
	}

	return jsonResponse(
		{
			ok: true,
			id: resendId,
			mode: data.mode,
			bookingUrl,
		},
		200,
	);
};

export const ALL: APIRoute = () =>
	jsonResponse({ ok: false, error: "method-not-allowed" }, 405);

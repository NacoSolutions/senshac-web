const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const DEFAULT_BOOKING_URL =
	"https://cal.com/senshac/consultoria-estrategica";

export const AGENT_INQUIRY_MODES = Object.freeze([
	"direct",
	"guided",
	"consultation",
]);

export const AGENT_INQUIRY_LANGS = Object.freeze(["es", "ca", "en"]);

export const AGENT_INQUIRY_LIMITS = Object.freeze({
	name: 200,
	email: 254,
	message: 4000,
	phone: 80,
	company: 200,
	situation: 200,
	service: 200,
	agentName: 120,
});

function readOptionalString(payload, key, maxLength) {
	const raw = payload[key];
	if (raw === undefined || raw === null) {
		return { ok: true, value: "" };
	}
	if (typeof raw !== "string") {
		return { ok: false, error: "invalid-field-type", field: key };
	}
	const value = raw.trim();
	if (value.length > maxLength) {
		return { ok: false, error: "field-too-long", field: key };
	}
	return { ok: true, value };
}

function readRequiredString(payload, key, maxLength) {
	const raw = payload[key];
	if (raw === undefined || raw === null) {
		return { ok: false, error: "missing-field", field: key };
	}
	if (typeof raw !== "string") {
		return { ok: false, error: "invalid-field-type", field: key };
	}
	const value = raw.trim();
	if (!value) {
		return { ok: false, error: "missing-field", field: key };
	}
	if (value.length > maxLength) {
		return { ok: false, error: "field-too-long", field: key };
	}
	return { ok: true, value };
}

export function validateAgentInquiryJson(payload) {
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
		return { ok: false, error: "invalid-payload" };
	}

	const honeypot = payload.website_hp;
	if (
		(typeof honeypot === "string" && honeypot.trim() !== "") ||
		(typeof honeypot !== "string" &&
			honeypot !== undefined &&
			honeypot !== null &&
			honeypot !== false)
	) {
		return { ok: false, error: "honeypot" };
	}

	let mode = "direct";
	if (payload.mode !== undefined && payload.mode !== null && payload.mode !== "") {
		if (typeof payload.mode !== "string") {
			return { ok: false, error: "invalid-mode", field: "mode" };
		}
		const trimmedMode = payload.mode.trim();
		if (!AGENT_INQUIRY_MODES.includes(trimmedMode)) {
			return { ok: false, error: "invalid-mode", field: "mode" };
		}
		mode = trimmedMode;
	}

	let lang = "es";
	if (payload.lang !== undefined && payload.lang !== null && payload.lang !== "") {
		if (typeof payload.lang !== "string") {
			return { ok: false, error: "invalid-lang", field: "lang" };
		}
		const trimmedLang = payload.lang.trim().toLowerCase();
		if (!AGENT_INQUIRY_LANGS.includes(trimmedLang)) {
			return { ok: false, error: "invalid-lang", field: "lang" };
		}
		lang = trimmedLang;
	}

	const name = readRequiredString(payload, "name", AGENT_INQUIRY_LIMITS.name);
	if (!name.ok) return name;

	const email = readRequiredString(payload, "email", AGENT_INQUIRY_LIMITS.email);
	if (!email.ok) return email;
	if (!EMAIL_REGEX.test(email.value)) {
		return { ok: false, error: "invalid-email", field: "email" };
	}

	const message = readRequiredString(
		payload,
		"message",
		AGENT_INQUIRY_LIMITS.message,
	);
	if (!message.ok) return message;

	const phone = readOptionalString(payload, "phone", AGENT_INQUIRY_LIMITS.phone);
	if (!phone.ok) return phone;

	const company = readOptionalString(
		payload,
		"company",
		AGENT_INQUIRY_LIMITS.company,
	);
	if (!company.ok) return company;

	const situation = readOptionalString(
		payload,
		"situation",
		AGENT_INQUIRY_LIMITS.situation,
	);
	if (!situation.ok) return situation;

	const service = readOptionalString(
		payload,
		"service",
		AGENT_INQUIRY_LIMITS.service,
	);
	if (!service.ok) return service;

	const agentName = readOptionalString(
		payload,
		"agentName",
		AGENT_INQUIRY_LIMITS.agentName,
	);
	if (!agentName.ok) return agentName;

	return {
		ok: true,
		data: {
			mode,
			name: name.value,
			email: email.value,
			message: message.value,
			phone: phone.value,
			company: company.value,
			lang,
			situation: situation.value,
			service: service.value,
			agentName: agentName.value,
		},
	};
}

export function resolveConsultationBookingUrl(contact, lang = "es") {
	const normalizedLang =
		typeof lang === "string" ? lang.trim().toLowerCase() : "es";
	const localized = contact?.consultationBookingUrls?.[normalizedLang];
	if (typeof localized === "string" && localized.trim()) {
		return localized.trim();
	}
	const fallback = contact?.consultationBookingUrl;
	if (typeof fallback === "string" && fallback.trim()) {
		return fallback.trim();
	}
	return "";
}

export function resolveAllConsultationBookingUrls(contact) {
	return {
		es:
			stripCalcomEmbedParams(resolveConsultationBookingUrl(contact, "es")) ||
			DEFAULT_BOOKING_URL,
		ca:
			stripCalcomEmbedParams(resolveConsultationBookingUrl(contact, "ca")) ||
			DEFAULT_BOOKING_URL,
		en:
			stripCalcomEmbedParams(resolveConsultationBookingUrl(contact, "en")) ||
			DEFAULT_BOOKING_URL,
	};
}

export function stripCalcomEmbedParams(baseUrl) {
	if (typeof baseUrl !== "string" || !baseUrl.trim()) return "";
	try {
		const url = new URL(baseUrl.trim());
		if (url.protocol !== "https:") return "";
		url.searchParams.delete("embed");
		url.searchParams.delete("theme");
		return url.toString();
	} catch {
		return "";
	}
}

export function buildCalcomPrefillUrl(baseUrl, prefill = {}) {
	const cleaned = stripCalcomEmbedParams(baseUrl);
	if (!cleaned) return "";
	const url = new URL(cleaned);
	const { name, email, notes } = prefill ?? {};
	if (typeof name === "string" && name.trim()) {
		url.searchParams.set("name", name.trim());
	}
	if (typeof email === "string" && email.trim()) {
		url.searchParams.set("email", email.trim());
	}
	if (typeof notes === "string" && notes.trim()) {
		url.searchParams.set("notes", notes.trim());
	}
	return url.toString();
}

export function extractRichText(node) {
	if (!node) return "";
	if (typeof node === "string") return node.trim();
	if (Array.isArray(node)) {
		return node
			.map((item) => extractRichText(item))
			.filter(Boolean)
			.join("\n\n");
	}
	if (typeof node === "object") {
		if (typeof node.text === "string") return node.text;
		if (Array.isArray(node.children)) {
			const isBlockContainer = node.type === "root" || node.type === "ul" || node.type === "ol";
			const parts = node.children
				.map((child) => extractRichText(child))
				.filter(Boolean);
			return parts.join(isBlockContainer ? "\n\n" : "").trim();
		}
	}
	return "";
}

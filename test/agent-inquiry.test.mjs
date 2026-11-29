import assert from "node:assert/strict";
import test from "node:test";
import {
	AGENT_INQUIRY_LIMITS,
	buildCalcomPrefillUrl,
	DEFAULT_BOOKING_URL,
	extractRichText,
	resolveAllConsultationBookingUrls,
	resolveConsultationBookingUrl,
	stripCalcomEmbedParams,
	validateAgentInquiryJson,
} from "../src/utils/agent-inquiry.mjs";

test("validateAgentInquiryJson accepts valid direct payload with defaults", () => {
	const result = validateAgentInquiryJson({
		name: "  Laura Martín ",
		email: " laura@example.com ",
		message: "  Buscamos interiorismo para cafetería en Barcelona. ",
	});

	assert.equal(result.ok, true);
	assert.deepEqual(result.data, {
		mode: "direct",
		name: "Laura Martín",
		email: "laura@example.com",
		message: "Buscamos interiorismo para cafetería en Barcelona.",
		phone: "",
		company: "",
		lang: "es",
		situation: "",
		service: "",
		agentName: "",
	});
});

test("validateAgentInquiryJson accepts valid guided payload with optional fields", () => {
	const result = validateAgentInquiryJson({
		mode: "guided",
		name: "Marc Soler",
		email: "marc@botiga.cat",
		phone: "+34 600 123 456",
		company: "Botiga Nord",
		lang: "ca",
		situation: "existing-space",
		service: "decorative-restyling",
		message: "Volem renovar la botiga sense fer gran obra.",
		agentName: "Claude",
		website_hp: "",
	});

	assert.equal(result.ok, true);
	assert.deepEqual(result.data, {
		mode: "guided",
		name: "Marc Soler",
		email: "marc@botiga.cat",
		phone: "+34 600 123 456",
		company: "Botiga Nord",
		lang: "ca",
		situation: "existing-space",
		service: "decorative-restyling",
		message: "Volem renovar la botiga sense fer gran obra.",
		agentName: "Claude",
	});
});

test("validateAgentInquiryJson accepts valid consultation payload", () => {
	const result = validateAgentInquiryJson({
		mode: "consultation",
		name: "Elena Ruiz",
		email: "elena@studiosol.com",
		lang: "EN",
		service: "strategic-consultation",
		message: "Interested in the 90-minute strategic consultation.",
	});

	assert.equal(result.ok, true);
	assert.equal(result.data.mode, "consultation");
	assert.equal(result.data.lang, "en");
});

test("validateAgentInquiryJson rejects missing required fields", () => {
	for (const missingField of ["name", "email", "message"]) {
		const payload = {
			name: "Ana",
			email: "ana@example.com",
			message: "Hello",
		};
		delete payload[missingField];
		const result = validateAgentInquiryJson(payload);
		assert.equal(result.ok, false);
		assert.equal(result.error, "missing-field");
		assert.equal(result.field, missingField);
	}
});

test("validateAgentInquiryJson rejects invalid email", () => {
	const result = validateAgentInquiryJson({
		name: "Ana",
		email: "not-an-email",
		message: "Hello",
	});

	assert.equal(result.ok, false);
	assert.equal(result.error, "invalid-email");
	assert.equal(result.field, "email");
});

test("validateAgentInquiryJson rejects invalid mode and lang", () => {
	const badMode = validateAgentInquiryJson({
		mode: "unknown",
		name: "Ana",
		email: "ana@example.com",
		message: "Hello",
	});
	assert.equal(badMode.ok, false);
	assert.equal(badMode.error, "invalid-mode");

	const badLang = validateAgentInquiryJson({
		lang: "fr",
		name: "Ana",
		email: "ana@example.com",
		message: "Hello",
	});
	assert.equal(badLang.ok, false);
	assert.equal(badLang.error, "invalid-lang");
});

test("validateAgentInquiryJson rejects filled honeypot", () => {
	const result = validateAgentInquiryJson({
		name: "Bot",
		email: "bot@example.com",
		message: "Spam",
		website_hp: "https://spam.example",
	});

	assert.equal(result.ok, false);
	assert.equal(result.error, "honeypot");
});

test("validateAgentInquiryJson enforces field length limits", () => {
	const cases = [
		["name", "a".repeat(AGENT_INQUIRY_LIMITS.name + 1)],
		["email", `${"a".repeat(AGENT_INQUIRY_LIMITS.email - 5)}@b.com`],
		["message", "m".repeat(AGENT_INQUIRY_LIMITS.message + 1)],
		["phone", "1".repeat(AGENT_INQUIRY_LIMITS.phone + 1)],
		["company", "c".repeat(AGENT_INQUIRY_LIMITS.company + 1)],
		["agentName", "x".repeat(AGENT_INQUIRY_LIMITS.agentName + 1)],
	];

	for (const [field, value] of cases) {
		const payload = {
			name: "Ana",
			email: "ana@example.com",
			message: "Valid message",
			[field]: value,
		};
		const result = validateAgentInquiryJson(payload);
		assert.equal(result.ok, false, `expected ${field} to fail length check`);
		assert.equal(result.error, "field-too-long");
		assert.equal(result.field, field);
	}
});

test("validateAgentInquiryJson rejects non-object payloads and invalid field types", () => {
	assert.deepEqual(validateAgentInquiryJson(null), {
		ok: false,
		error: "invalid-payload",
	});
	assert.deepEqual(validateAgentInquiryJson([]), {
		ok: false,
		error: "invalid-payload",
	});

	const badType = validateAgentInquiryJson({
		name: "Ana",
		email: "ana@example.com",
		message: "Hello",
		phone: 123456789,
	});
	assert.equal(badType.ok, false);
	assert.equal(badType.error, "invalid-field-type");
	assert.equal(badType.field, "phone");
});

test("buildCalcomPrefillUrl strips embed/theme and appends prefill params", () => {
	const cleaned = stripCalcomEmbedParams(
		"https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light",
	);
	assert.equal(cleaned, "https://cal.com/senshac/consultoria-estrategica");

	const prefilled = buildCalcomPrefillUrl(
		"https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light",
		{
			name: "Laura Martín",
			email: "laura@example.com",
			notes: "Café 95m2 in Barcelona",
		},
	);
	const parsed = new URL(prefilled);
	assert.equal(parsed.origin, "https://cal.com");
	assert.equal(parsed.pathname, "/senshac/consultoria-estrategica");
	assert.equal(parsed.searchParams.has("embed"), false);
	assert.equal(parsed.searchParams.has("theme"), false);
	assert.equal(parsed.searchParams.get("name"), "Laura Martín");
	assert.equal(parsed.searchParams.get("email"), "laura@example.com");
	assert.equal(parsed.searchParams.get("notes"), "Café 95m2 in Barcelona");
});

test("buildCalcomPrefillUrl rejects non-https or invalid URLs", () => {
	assert.equal(buildCalcomPrefillUrl("http://cal.com/senshac"), "");
	assert.equal(buildCalcomPrefillUrl("not a url"), "");
	assert.equal(buildCalcomPrefillUrl(""), "");
});

test("resolveConsultationBookingUrl resolves localized URL with fallback to default", () => {
	const contact = {
		consultationBookingUrl:
			"  https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light  ",
		consultationBookingUrls: {
			es: " https://cal.com/senshac/consultoria-estrategica-es?embed=true ",
			ca: "https://cal.com/senshac/consultoria-estrategica-ca?embed=true",
			en: "   ",
		},
	};

	assert.equal(
		resolveConsultationBookingUrl(contact),
		"https://cal.com/senshac/consultoria-estrategica-es?embed=true",
	);
	assert.equal(
		resolveConsultationBookingUrl(contact, "ca"),
		"https://cal.com/senshac/consultoria-estrategica-ca?embed=true",
	);
	assert.equal(
		resolveConsultationBookingUrl(contact, "CA"),
		"https://cal.com/senshac/consultoria-estrategica-ca?embed=true",
	);
	assert.equal(
		resolveConsultationBookingUrl(contact, "en"),
		"https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light",
	);
	assert.equal(
		resolveConsultationBookingUrl(contact, "fr"),
		"https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light",
	);
	assert.equal(resolveConsultationBookingUrl({}, "es"), "");
	assert.equal(resolveConsultationBookingUrl(null, "en"), "");
});

test("resolveAllConsultationBookingUrls returns stripped localized URLs with fallbacks", () => {
	const contact = {
		consultationBookingUrl:
			"https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light",
		consultationBookingUrls: {
			es: "https://cal.com/senshac/consultoria-estrategica?embed=true&theme=light",
			ca: "https://cal.com/senshac/consultoria-estrategica-ca?embed=true&theme=dark",
			en: "https://cal.com/senshac/strategic-consultation?embed=true&theme=light",
		},
	};

	assert.deepEqual(resolveAllConsultationBookingUrls(contact), {
		es: "https://cal.com/senshac/consultoria-estrategica",
		ca: "https://cal.com/senshac/consultoria-estrategica-ca",
		en: "https://cal.com/senshac/strategic-consultation",
	});

	assert.deepEqual(
		resolveAllConsultationBookingUrls({
			consultationBookingUrl:
				"https://cal.com/senshac/default-event?embed=true",
			consultationBookingUrls: {
				ca: "https://cal.com/senshac/ca-event?theme=light",
			},
		}),
		{
			es: "https://cal.com/senshac/default-event",
			ca: "https://cal.com/senshac/ca-event",
			en: "https://cal.com/senshac/default-event",
		},
	);

	assert.deepEqual(resolveAllConsultationBookingUrls(null), {
		es: DEFAULT_BOOKING_URL,
		ca: DEFAULT_BOOKING_URL,
		en: DEFAULT_BOOKING_URL,
	});
});

test("extractRichText converts Tina rich-text AST and plain strings", () => {
	assert.equal(extractRichText("  Plain text  "), "Plain text");
	assert.equal(
		extractRichText({
			type: "root",
			children: [
				{
					type: "p",
					children: [{ type: "text", text: "First paragraph." }],
				},
				{
					type: "p",
					children: [{ type: "text", text: "Second paragraph." }],
				},
			],
		}),
		"First paragraph.\n\nSecond paragraph.",
	);
});

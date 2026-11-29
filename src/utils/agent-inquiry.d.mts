export type AgentInquiryMode = "direct" | "guided" | "consultation";
export type AgentInquiryLang = "es" | "ca" | "en";

export const DEFAULT_BOOKING_URL: string;
export const AGENT_INQUIRY_MODES: readonly AgentInquiryMode[];
export const AGENT_INQUIRY_LANGS: readonly AgentInquiryLang[];
export const AGENT_INQUIRY_LIMITS: Readonly<{
	name: number;
	email: number;
	message: number;
	phone: number;
	company: number;
	situation: number;
	service: number;
	agentName: number;
}>;

export interface AgentInquiryData {
	mode: AgentInquiryMode;
	name: string;
	email: string;
	message: string;
	phone: string;
	company: string;
	lang: AgentInquiryLang;
	situation: string;
	service: string;
	agentName: string;
}

export type AgentInquiryValidationResult =
	| { ok: true; data: AgentInquiryData }
	| {
			ok: false;
			error:
				| "invalid-payload"
				| "honeypot"
				| "invalid-mode"
				| "invalid-lang"
				| "invalid-field-type"
				| "missing-field"
				| "field-too-long"
				| "invalid-email";
			field?: string;
	  };

export function validateAgentInquiryJson(
	payload: unknown,
): AgentInquiryValidationResult;

export interface ConsultationBookingContact {
	consultationBookingUrl?: string | null;
	consultationBookingUrls?: Partial<Record<AgentInquiryLang, string | null>> | null;
}

export function resolveConsultationBookingUrl(
	contact?: ConsultationBookingContact | null,
	lang?: AgentInquiryLang | string,
): string;

export function resolveAllConsultationBookingUrls(
	contact?: ConsultationBookingContact | null,
): Record<AgentInquiryLang, string>;

export function stripCalcomEmbedParams(baseUrl?: string | null): string;

export function buildCalcomPrefillUrl(
	baseUrl?: string | null,
	prefill?: {
		name?: string;
		email?: string;
		notes?: string;
	},
): string;

export function extractRichText(node: unknown): string;

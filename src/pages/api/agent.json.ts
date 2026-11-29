// src/pages/api/agent.json.ts
export const prerender = true;

import { getCollection, getEntry } from "astro:content";
import type { APIRoute } from "astro";
import {
	DEFAULT_BOOKING_URL,
	extractRichText,
	resolveAllConsultationBookingUrls,
} from "../../utils/agent-inquiry.mjs";
import { getSiteConfig } from "../../utils/site-config";

export const GET: APIRoute = async () => {
	let site: Awaited<ReturnType<typeof getSiteConfig>>;
	try {
		site = await getSiteConfig();
	} catch {
		return new Response(
			JSON.stringify({ ok: false, error: "site-config-not-found" }),
			{
				status: 500,
				headers: { "Content-Type": "application/json; charset=utf-8" },
			},
		);
	}

	const defaultLocale = site.defaultLocale;
	const siteUrl = site.siteUrl.replace(/\/+$/, "");
	const bookingUrls = resolveAllConsultationBookingUrls(site.contact);
	const defaultLang =
		defaultLocale === "ca" || defaultLocale === "en" ? defaultLocale : "es";
	const bookingUrl = bookingUrls[defaultLang] || DEFAULT_BOOKING_URL;
	const whatsappNumber = (
		site.contact.phoneLink ||
		site.contact.phone ||
		""
	).replace(/\D/g, "");

	const [projects, servicesPage] = await Promise.all([
		getCollection("projects"),
		getEntry("pages", `${defaultLocale}/services`),
	]);

	const publishedProjects = projects
		.filter((p) => p.id.startsWith(`${defaultLocale}/`) && !p.data.draft)
		.map((p) => ({
			title: p.data.title,
			slug: p.data.slug,
			description: p.data.description,
			tags: p.data.tags ?? [],
			url: `${siteUrl}/${defaultLocale}/works/${p.data.slug}`,
		}));

	const socialLinks = site.socialLinks
		.filter((link) => link.name.toLowerCase() !== "houzz")
		.map((link) => ({
			name: link.name,
			url: link.url,
		}));

	const serviceBlocks = (
		servicesPage?.data as { blocks?: any[] } | undefined
	)?.blocks;
	const listBlock = serviceBlocks?.find(
		(block) => block?._template === "list" && Array.isArray(block.items),
	);
	const tierDescriptions = new Map<string, string>();
	if (listBlock) {
		for (const item of listBlock.items) {
			if (typeof item.href === "string") {
				const match = item.href.match(/service=([a-z-]+)/);
				if (match) {
					tierDescriptions.set(match[1], extractRichText(item.text));
				}
			}
		}
	}

	const payload = {
		schemaVersion: "1.0",
		studio: {
			name: site.company.name,
			legalName: site.company.legalName ?? site.company.name,
			tagline: site.company.tagline ?? "",
			description: extractRichText(site.company.description),
			founder: site.founder.name,
			location: site.contact.location,
			siteUrl,
			locales: site.locales,
			defaultLocale,
		},
		contact: {
			email: site.contact.email,
			phone: site.contact.phone,
			whatsapp: whatsappNumber ? `https://wa.me/${whatsappNumber}` : null,
			directContactUrl: `${siteUrl}/${defaultLocale}/contact`,
			guidedQuestionnaireUrl: `${siteUrl}/${defaultLocale}/contact?mode=guided`,
			guidedQueryParams: {
				mode: "guided",
				situation: ["first-space", "existing-space", "growth"],
				service: [
					"integral",
					"decorative-restyling",
					"strategic-consultation",
					"other-challenge",
				],
			},
			booking: {
				url: bookingUrl,
				bookingUrls,
				prefillParams: {
					name: "Client full name",
					email: "Client email address",
					notes: "Brief summary of business, space, and goals",
				},
				exampleUrl: `${bookingUrl}?name=Jane+Doe&email=jane%40example.com&notes=Retail+space+in+Barcelona`,
			},
		},
		services: [
			{
				id: "strategic-consultation",
				name: "Consultoría Estratégica",
				price: "360 EUR + IVA",
				durationMinutes: 90,
				deliverable: "Strategic roadmap delivered within 72 hours",
				creditedTowardProject: true,
				summary:
					tierDescriptions.get("strategic-consultation") ||
					"90-minute strategic session with a written roadmap delivered within 72 hours. 100% credited toward integral or rebranding projects.",
				url: `${siteUrl}/${defaultLocale}/methods/consultation`,
				bookingUrl,
				bookingUrls,
			},
			{
				id: "decorative-restyling",
				name: "Proyecto Decorativo y Restyling",
				summary:
					tierDescriptions.get("decorative-restyling") ||
					"Spatial concept, brand expression, furniture, lighting, and bespoke pieces with minimal or no construction.",
				url: `${siteUrl}/${defaultLocale}/methods`,
				inquiryUrl: `${siteUrl}/${defaultLocale}/contact?mode=guided&service=decorative-restyling`,
			},
			{
				id: "integral",
				name: "Proyecto Integral",
				summary:
					tierDescriptions.get("integral") ||
					"360° end-to-end support from initial brand & spatial strategy through construction supervision and opening.",
				url: `${siteUrl}/${defaultLocale}/methods`,
				inquiryUrl: `${siteUrl}/${defaultLocale}/contact?mode=guided&service=integral`,
			},
		],
		projects: publishedProjects,
		social: socialLinks,
		markdownNegotiation: true,
		markdownNegotiationDetails: {
			acceptHeader: "text/markdown",
			suffixSupport: ".md",
		},
		endpoints: {
			llms: `${siteUrl}/llms.txt`,
			llmsFull: `${siteUrl}/llms-full.txt`,
			agent: `${siteUrl}/api/agent.json`,
			inquirySchema: "GET /api/inquiry",
			inquirySubmit: "POST /api/inquiry",
			booking: bookingUrl,
			bookingUrls,
		},
	};

	return new Response(JSON.stringify(payload, null, 2), {
		status: 200,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "public, max-age=3600",
			"Access-Control-Allow-Origin": "*",
		},
	});
};

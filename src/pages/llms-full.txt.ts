// src/pages/llms-full.txt.ts

import { getCollection, getEntry } from "astro:content";
import type { APIRoute } from "astro";
import {
	DEFAULT_BOOKING_URL,
	extractRichText,
	resolveAllConsultationBookingUrls,
} from "../utils/agent-inquiry.mjs";
import { getSiteConfig } from "../utils/site-config";

function formatServicesSection(blocks: any[] | undefined): string {
	if (!Array.isArray(blocks) || blocks.length === 0) return "";
	const sections: string[] = [];

	const listBlock = blocks.find(
		(block) => block?._template === "list" && Array.isArray(block.items),
	);
	if (listBlock) {
		const tiers = listBlock.items
			.map((item: any) => {
				const title = item.title || "";
				const body = extractRichText(item.text);
				return `### ${title}\n\n${body}`;
			})
			.join("\n\n");
		if (tiers) {
			sections.push(`## Service Tiers\n\n${tiers}`);
		}
	}

	const accordionBlocks = blocks.filter(
		(block) => block?._template === "accordion" && Array.isArray(block.items),
	);
	const processBlock = accordionBlocks.find((block) =>
		block.items.some((item: any) => Boolean(item.number)),
	);
	if (processBlock) {
		const steps = processBlock.items
			.map((item: any) => {
				const heading = item.number
					? `### ${item.number}. ${item.title}`
					: `### ${item.title}`;
				const details = Array.isArray(item.details)
					? item.details
							.map((detail: any) => {
								const detailText = extractRichText(detail.text);
								if (!detailText) return "";
								return detail.label
									? `- **${detail.label}**: ${detailText}`
									: `- ${detailText}`;
							})
							.filter(Boolean)
							.join("\n")
					: "";
				return [heading, item.summary || "", details]
					.filter(Boolean)
					.join("\n\n");
			})
			.join("\n\n");
		if (steps) {
			sections.push(`## 4-Step Process\n\n${steps}`);
		}
	}

	const faqBlock = accordionBlocks.find((block) => block !== processBlock);
	if (faqBlock) {
		const faqs = faqBlock.items
			.map((item: any) => {
				const extraDetails = Array.isArray(item.details)
					? item.details
							.map((detail: any) => extractRichText(detail.text))
							.filter(Boolean)
							.join("\n\n")
					: "";
				const answer = [item.summary || "", extraDetails]
					.filter(Boolean)
					.join("\n\n");
				return `### ${item.title}\n\n${answer}`;
			})
			.join("\n\n");
		if (faqs) {
			sections.push(`## Frequently Asked Questions (FAQs)\n\n${faqs}`);
		}
	}

	return sections.join("\n\n");
}

function formatAboutSection(blocks: any[] | undefined): string {
	if (!Array.isArray(blocks) || blocks.length === 0) return "";
	const parts: string[] = [];

	for (const block of blocks) {
		if (!block || typeof block !== "object") continue;
		if (block._template === "statement") {
			const statementText =
				typeof block.statement === "string"
					? block.statement.replace(/\n+/g, " ")
					: "";
			const contentText = extractRichText(block.content);
			if (statementText) parts.push(`> ${statementText}`);
			if (contentText) parts.push(contentText);
		} else if (block._template === "text" && block.body) {
			const bodyText = extractRichText(block.body);
			if (bodyText) {
				parts.push(
					block.title ? `### ${block.title}\n\n${bodyText}` : bodyText,
				);
			}
		} else if (block._template === "list" && Array.isArray(block.items)) {
			const itemsText = block.items
				.map((item: any) => {
					const desc = extractRichText(item.text);
					return desc ? `- **${item.title}**: ${desc}` : `- ${item.title}`;
				})
				.join("\n");
			if (itemsText) {
				parts.push(
					block.title ? `### ${block.title}\n\n${itemsText}` : itemsText,
				);
			}
		}
	}

	return parts.length ? `## Studio & Founder Mission\n\n${parts.join("\n\n")}` : "";
}

export const GET: APIRoute = async () => {
	let site: Awaited<ReturnType<typeof getSiteConfig>>;
	try {
		site = await getSiteConfig();
	} catch {
		return new Response("Site config not found", { status: 500 });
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

	const [projects, servicesPage, aboutPage] = await Promise.all([
		getCollection("projects"),
		getEntry("pages", `${defaultLocale}/services`),
		getEntry("pages", `${defaultLocale}/about`),
	]);

	// Published projects only (default locale)
	const projectList = projects
		.filter((p) => p.id.startsWith(`${defaultLocale}/`) && !p.data.draft)
		.map((p) => {
			const tags = p.data.tags?.join(", ") || "";
			return `### [${p.data.title}](${siteUrl}/${defaultLocale}/works/${p.data.slug})\n\n${p.data.description}${tags ? `\n\nTags: ${tags}` : ""}`;
		})
		.join("\n\n---\n\n");

	// Filter out hidden Houzz social links
	const socialLinks = site.socialLinks
		.filter((link) => link.name.toLowerCase() !== "houzz")
		.map((link) => `- [${link.name}](${link.url})`)
		.join("\n");

	const languageLinks = site.locales
		.map((locale) => `- ${locale.toUpperCase()}: ${siteUrl}/${locale}/`)
		.join("\n");

	const aboutSection = formatAboutSection(
		(aboutPage?.data as { blocks?: any[] } | undefined)?.blocks,
	);
	const servicesSection = formatServicesSection(
		(servicesPage?.data as { blocks?: any[] } | undefined)?.blocks,
	);

	const llmsTxt = `# ${site.company.name} - Full Content Directory

> ${site.company.tagline}

${site.company.name} is a ${site.contact.location.city}-based interior design studio. Founded by ${site.founder.name}, we create sensory experiences through thoughtful design.

## Contact

- Email: ${site.contact.email}
- Phone: ${site.contact.phone}${whatsappNumber ? `\n- WhatsApp: https://wa.me/${whatsappNumber}` : ""}
- Location: ${site.contact.location.city}, ${site.contact.location.country}
- Direct Contact: ${siteUrl}/${defaultLocale}/contact
- Guided Questionnaire: ${siteUrl}/${defaultLocale}/contact?mode=guided (supports \`?situation=first-space|existing-space|growth&service=integral|decorative-restyling|strategic-consultation|other-challenge\`)
- Strategic Consultation Booking (Cal.com):
  - ES: ${bookingUrls.es}
  - CA: ${bookingUrls.ca}
  - EN: ${bookingUrls.en}
  (supports prefill params \`?name=...&email=...&notes=...\`)

## Strategic Consultation

- Page: ${siteUrl}/${defaultLocale}/methods/consultation
- Offering: Consultoría Estratégica — 360 € + IVA
- Format: 90-minute strategic session + written strategic roadmap delivered within 72 hours
- Credit: 100% credited toward integral or rebranding projects if hired afterwards
- Direct Booking URLs:
  - ES: ${bookingUrls.es}
  - CA: ${bookingUrls.ca}
  - EN: ${bookingUrls.en}
- Prefill Parameters: \`?name=<Full Name>&email=<Email>&notes=<Project Summary>\`

## Core Pages

- [Home](${siteUrl}/${defaultLocale}/)
- [Studio](${siteUrl}/${defaultLocale}/studio)
- [Methods & Services](${siteUrl}/${defaultLocale}/methods)
- [Consultoría Estratégica](${siteUrl}/${defaultLocale}/methods/consultation)
- [Works](${siteUrl}/${defaultLocale}/works)
- [Contact (Direct)](${siteUrl}/${defaultLocale}/contact)
- [Contact (Guided Questionnaire)](${siteUrl}/${defaultLocale}/contact?mode=guided)
${aboutSection ? `\n${aboutSection}\n` : ""}${servicesSection ? `\n${servicesSection}\n` : ""}
## Full Project Directory

${projectList}

## Agent & Machine-Readable API

- Markdown Content Negotiation: Send \`Accept: text/markdown\` (or append \`.md\`) on any HTML page to receive clean YAML-frontmatter Markdown.
- Agent Discovery JSON: \`GET ${siteUrl}/api/agent.json\`
- Inquiry JSON Schema & Examples: \`GET ${siteUrl}/api/inquiry\`
- Submit JSON Inquiry: \`POST ${siteUrl}/api/inquiry\` (\`Content-Type: application/json\`, supports \`mode\`: \`direct\` | \`guided\` | \`consultation\`)
- Cal.com Prefill Booking: \`${bookingUrl}?name=<Name>&email=<Email>&notes=<Summary>\` (ES: ${bookingUrls.es} | CA: ${bookingUrls.ca} | EN: ${bookingUrls.en})

## Languages Supported

${languageLinks}

## Social Media

${socialLinks}

## Technical

- Compact LLMs Index: ${siteUrl}/llms.txt
- Agent Discovery: ${siteUrl}/api/agent.json
- Inquiry API: ${siteUrl}/api/inquiry
- Sitemap: ${siteUrl}/sitemap.xml
- Robots: ${siteUrl}/robots.txt
`;

	return new Response(llmsTxt, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "public, max-age=86400",
		},
	});
};

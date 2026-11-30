// src/pages/llms.txt.ts

import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import {
	DEFAULT_BOOKING_URL,
	resolveAllConsultationBookingUrls,
} from "../utils/agent-inquiry.mjs";
import { getSiteConfig } from "../utils/site-config";

export const GET: APIRoute = async () => {
	let site: Awaited<ReturnType<typeof getSiteConfig>>;
	try {
		site = await getSiteConfig();
	} catch {
		return new Response("Site config not found", { status: 500 });
	}

	const projects = await getCollection("projects");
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

	// Published projects only (default locale as primary)
	const projectList = projects
		.filter((p) => p.id.startsWith(`${defaultLocale}/`) && !p.data.draft)
		.map(
			(p) =>
				`- [${p.data.title}](${siteUrl}/${defaultLocale}/works/${p.data.slug})`,
		)
		.join("\n");

	// Filter out hidden Houzz social links
	const socialLinks = site.socialLinks
		.filter((link) => link.name.toLowerCase() !== "houzz")
		.map((link) => `- [${link.name}](${link.url})`)
		.join("\n");

	const languageLinks = site.locales
		.map((locale) => `- ${locale.toUpperCase()}: ${siteUrl}/${locale}/`)
		.join("\n");

	const llmsTxt = `# ${site.company.name} - ${site.company.description}

> ${site.company.tagline}

${site.company.name} is a ${site.contact.location.city}-based interior design studio. Founded by ${site.founder.name}, we create sensory experiences through thoughtful design.

## Contact

- Email: ${site.contact.email}
- Phone: ${site.contact.phone}${whatsappNumber ? `\n- WhatsApp: https://wa.me/${whatsappNumber}` : ""}
- Location: ${site.contact.location.city}, ${site.contact.location.country}
- Direct Contact: ${siteUrl}/${defaultLocale}/contact
- Guided Questionnaire: ${siteUrl}/${defaultLocale}/contact?mode=guided (supports optional query params \`?situation=first-space|existing-space|growth&service=integral|decorative-restyling|strategic-consultation|other-challenge\`)
- Strategic Consultation Booking (Cal.com):
  - ES: ${bookingUrls.es}
  - CA: ${bookingUrls.ca}
  - EN: ${bookingUrls.en}
  (supports prefill params \`?name=...&email=...&notes=...\`)

## Pages

- [Home](${siteUrl}/${defaultLocale}/)
- [Studio](${siteUrl}/${defaultLocale}/studio)
- [Methods & Services](${siteUrl}/${defaultLocale}/methods)
- [Consultoría Estratégica — 295 € + IVA](${siteUrl}/${defaultLocale}/methods/consultation) — 90-minute strategic session, 72h written roadmap, 100% credited toward integral or rebranding projects. Book directly: ${bookingUrl}
- [Works](${siteUrl}/${defaultLocale}/works)
- [Contact (Direct)](${siteUrl}/${defaultLocale}/contact)
- [Contact (Guided Questionnaire)](${siteUrl}/${defaultLocale}/contact?mode=guided)

## Projects

${projectList}

## Languages

${languageLinks}

## Social

${socialLinks}

## Agent & Machine-Readable API

- Markdown Content Negotiation: Send \`Accept: text/markdown\` (or append \`.md\`) on any HTML page to receive clean YAML-frontmatter Markdown.
- Agent Discovery JSON: \`GET ${siteUrl}/api/agent.json\`
- Inquiry JSON Schema & Examples: \`GET ${siteUrl}/api/inquiry\`
- Submit JSON Inquiry: \`POST ${siteUrl}/api/inquiry\` (\`Content-Type: application/json\`, modes: \`direct\`, \`guided\`, \`consultation\`)
- Cal.com Prefill Booking: \`${bookingUrl}?name=<Name>&email=<Email>&notes=<Summary>\` (ES: ${bookingUrls.es} | CA: ${bookingUrls.ca} | EN: ${bookingUrls.en})

## Technical

- Full LLMs Directory: ${siteUrl}/llms-full.txt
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

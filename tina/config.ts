// tina/config.ts
import { defineConfig, type TinaField } from "tinacms";
import { DEFAULT_TYPOGRAPHY_PRESET, TYPOGRAPHY_PRESET_OPTIONS } from "../src/utils/typography.mjs";

// ============================================================================
// SHARED FIELD DEFINITIONS
// ============================================================================

// R2 media identifier field object (for nested use)
const imageFields: TinaField[] = [
	{ type: "image" as const, name: "mediaId", label: "R2 Media Identifier" },
	{ type: "string" as const, name: "alt", label: "Alt Text" },
];

// Gallery field object (for nested use)
const galleryFields: TinaField[] = [
	{ type: "number" as const, name: "cols", label: "Columns" },
	{
		type: "object" as const,
		name: "images",
		label: "Images",
		list: true,
		fields: imageFields,
	},
];

// ============================================================================
// SITE CONFIG FIELDS
// ============================================================================

const appearancePresets = [
	"transparent-adaptive",
	"transparent-light",
	"transparent-dark",
	"opaque-light",
	"opaque-dark",
];
const SAFE_RICH_TEXT_TOOLBAR = ["heading", "bold", "italic", "strikethrough", "link", "ul", "ol", "quote"] as const;

const chromeFields: TinaField = {
	type: "object",
	name: "chrome",
	label: "Site Chrome",
	fields: [
		...(["header", "footer"] as const).map((name) => ({
			type: "object" as const,
			name,
			label: name === "header" ? "Header" : "Footer",
			fields: [
				{
					type: "string" as const,
					name: "mode",
					label: "Mode",
					options: ["fixed", "scrolling"],
				},
				{
					type: "string" as const,
					name: "atFinal",
					label: "At Final Appearance",
					options: appearancePresets,
				},
				{
					type: "string" as const,
					name: "scrolling",
					label: "Scrolling Appearance",
					options: appearancePresets,
				},
			],
		})),
	],
};


const typographyFields: TinaField = {
	type: "object",
	name: "typography",
	label: "Typography",
	description: "Choose an approved sitewide font pairing. Text size and layout remain controlled by the design system.",
	fields: [
		{
			type: "string",
			name: "preset",
			label: "Sitewide font pairing",
			description: "Updates body and heading fonts using approved Senshac typefaces.",
			options: [...TYPOGRAPHY_PRESET_OPTIONS],
			ui: { defaultValue: DEFAULT_TYPOGRAPHY_PRESET },
			required: true,
		},
	],
};

const pageChromeFields: TinaField = {
	type: "object",
	name: "chrome",
	label: "Page Header & Footer",
	fields: [
		{
			type: "object",
			name: "header",
			label: "Header",
			fields: [
				{ type: "string", name: "style", label: "Layout Style", options: ["default", "transparent"] },
				{ type: "string", name: "mode", label: "Behavior", options: ["fixed", "scrolling"] },
				{ type: "string", name: "atFinal", label: "At Final Appearance", options: appearancePresets },
				{ type: "string", name: "scrolling", label: "Scrolling Appearance", options: appearancePresets },
			],
		},
		...(["footer"] as const).map((name) => ({
			type: "object" as const,
			name,
			label: "Footer",
			fields: [
				{ type: "string" as const, name: "mode", label: "Behavior", options: ["fixed", "scrolling"] },
				{ type: "string" as const, name: "atFinal", label: "At Final Appearance", options: appearancePresets },
				{ type: "string" as const, name: "scrolling", label: "Scrolling Appearance", options: appearancePresets },
			],
		})),
	],
};

const siteConfigFields: TinaField[] = [
	{ type: "string" as const, name: "siteUrl", label: "Site URL" },
	chromeFields,
	typographyFields,
	{ type: "string" as const, name: "locales", label: "Locales", list: true },
	{ type: "string" as const, name: "defaultLocale", label: "Default Locale" },
	{
		type: "object" as const,
		name: "company",
		label: "Company",
		fields: [
			{ name: "name", label: "Name", type: "string" },
			{ name: "legalName", label: "Legal Name", type: "string" },
			{
				name: "description",
				label: "Description",
				type: "string",
				ui: { component: "textarea" },
			},
			{ name: "tagline", label: "Tagline", type: "string" },
		],
	},
	{
		type: "object" as const,
		name: "contact",
		label: "Contact",
		fields: [
			{ name: "email", label: "Email", type: "string" },
			{ name: "phone", label: "Phone", type: "string" },
			{ name: "phoneLink", label: "Phone Link (no spaces)", type: "string" },
			{
				name: "consultationBookingUrl",
				label: "Consultation Booking URL (Cal.com / Google Calendar)",
				type: "string",
				description:
					"Optional HTTPS booking URL embedded on the Consultoría Estratégica page (Cal.com or Google Calendar Appointment Schedules).",
			},
			{
				type: "object" as const,
				name: "consultationBookingUrls",
				label: "Localized Consultation Booking URLs (Cal.com)",
				description:
					"Optional per-locale HTTPS booking URLs for ES, CA, and EN consultation pages (overrides Consultation Booking URL when set).",
				fields: [
					{ name: "es", label: "Spanish (ES)", type: "string" },
					{ name: "ca", label: "Catalan (CA)", type: "string" },
					{ name: "en", label: "English (EN)", type: "string" },
				],
			},
			{
				type: "object" as const,
				name: "location",
				label: "Location",
				fields: [
					{ name: "city", label: "City", type: "string" },
					{ name: "country", label: "Country Code", type: "string" },
				],
			},
		],
	},
	{
		type: "object" as const,
		name: "founder",
		label: "Founder",
		fields: [{ name: "name", label: "Name", type: "string" }],
	},
	{
		type: "object" as const,
		name: "socialLinks",
		label: "Social Links",
		list: true,
		fields: [
			{ name: "name", label: "Name", type: "string" },
			{ name: "url", label: "URL", type: "string" },
			{
				name: "icon",
				label: "Icon (Iconify)",
				type: "string",
				required: true,
				description:
					'UnoCSS icon class, e.g. "i-simple-icons-instagram" or "i-mdi-linkedin"',
			},
		],
	},
	{
		type: "object" as const,
		name: "branding",
		label: "Branding",
		fields: [
			{ name: "logo", label: "Logo Media ID", type: "image" },
			{ name: "logoWhite", label: "White Logo Media ID", type: "image" },
			{ name: "symbol", label: "Symbol Media ID", type: "image" },
			{ name: "symbolWhite", label: "White Symbol Media ID", type: "image" },
			{ name: "ogImage", label: "Default OG Media ID", type: "image" },
		],
	},
	{
		type: "object" as const,
		name: "seo",
		label: "SEO",
		fields: [{ name: "priceRange", label: "Price Range", type: "string" }],
	},
];

// ============================================================================
// BLOCK TEMPLATES
// ============================================================================

const contactFormBlock: TinaField = {
	name: "form",
	label: "Form",
	type: "object",
	fields: [
		{ type: "image", name: "mediaId", label: "R2 Media Identifier" },
		{ type: "string", name: "heading", label: "Heading" },
		{ type: "string", name: "subheading", label: "Subheading" },
	],
};

const editorialHeroBlock: TinaField = {
	name: "hero",
	label: "Hero",
	type: "object",
	fields: [
		{
			name: "title",
			label: "Title",
			type: "string",
			ui: { component: "textarea" },
		},
		{ name: "intro", label: "Introduction", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
		{ name: "ctaText", label: "Link Text", type: "string" },
		{ name: "ctaLink", label: "Link URL", type: "string" },
		{
			name: "mediaType",
			label: "Media Type",
			type: "string",
			options: ["image", "video"],
		},
		{ name: "mediaId", label: "R2 Media Identifier", type: "image" },
		{ name: "imageAlt", label: "Image Alt Text", type: "string" },
		{ name: "placeholderLabel", label: "Placeholder Label", type: "string" },
		{
			name: "objectFit",
			label: "Image Fit",
			type: "string",
			options: ["cover", "contain"],
		},
	],
};

const editorialBannerBlock: TinaField = {
	name: "banner",
	label: "Banner",
	type: "object",
	fields: [
		{
			name: "title",
			label: "Title",
			type: "string",
			ui: { component: "textarea" },
		},
		{ name: "subtitle", label: "Subtitle", type: "string" },
		{
			name: "topRight",
			label: "Top Right Slogan",
			type: "object",
			fields: [{ name: "lines", label: "Lines", type: "string", list: true }],
		},
		{ name: "mediaId", label: "R2 Media Identifier", type: "image" },
		{ name: "imageAlt", label: "Image Alt Text", type: "string" },
		{ name: "placeholderLabel", label: "Placeholder Label", type: "string" },
		{
			name: "objectFit",
			label: "Image Fit",
			type: "string",
			options: ["cover", "contain"],
		},
	],
};

const editorialCopyBlock: TinaField = {
	name: "text",
	label: "Text",
	type: "object",
	fields: [
		{ name: "eyebrow", label: "Eyebrow", type: "string" },
		{
			name: "title",
			label: "Title",
			type: "string",
			ui: { component: "textarea" },
		},
		{
			name: "headingLevel",
			label: "Heading Level",
			type: "string",
			options: ["h1", "h2"],
		},
		{
			name: "variant",
			label: "Layout",
			type: "string",
			options: ["brief", "concept", "strategy"],
		},
		{ name: "body", label: "Body", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
		{ name: "showStar", label: "Show Star Graphic", type: "boolean" },
	],
};

const editorialAccordionBlock: TinaField = {
	name: "accordion",
	label: "Accordion",
	type: "object",
	fields: [
		{ name: "intro", label: "Introduction", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
		{
			name: "items",
			label: "Accordion Items",
			type: "object",
			list: true,
			ui: {
				itemProps: (item) => ({
					label: `${item?.number || ""} ${item?.title || ""}`.trim(),
				}),
			},
			fields: [
				{ name: "number", label: "Number", type: "string" },
				{ name: "title", label: "Title", type: "string" },
				{
					name: "summary",
					label: "Summary",
					type: "string",
					ui: { component: "textarea" },
				},
				{ name: "open", label: "Open by Default", type: "boolean" },
				{
					name: "details",
					label: "Expanded Details",
					type: "object",
					list: true,
					ui: { itemProps: (item) => ({ label: item?.label }) },
					fields: [
						{ name: "label", label: "Label", type: "string" },
						{ name: "text", label: "Text", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
					],
				},
			],
		},
	],
};

const editorialRowsBlock: TinaField = {
	name: "list",
	label: "List",
	type: "object",
	fields: [
		{ name: "variant", label: "Layout variant", type: "string", options: ["default", "phase-scroll"] },
		{ name: "mediaId", label: "Anchor image (R2 media ID)", type: "image" },
		{ name: "imageAlt", label: "Anchor image alt text", type: "string" },
		{ name: "placeholderLabel", label: "Anchor image placeholder", type: "string" },
		{
			name: "title",
			label: "Title",
			type: "string",
			ui: { component: "textarea" },
		},
		{ name: "intro", label: "Introduction", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
		{
			name: "items",
			label: "Rows",
			type: "object",
			list: true,
			ui: { itemProps: (item) => ({ label: item?.title }) },
			fields: [
				{ name: "number", label: "Number", type: "string" },
				{ name: "title", label: "Title", type: "string" },
				{ name: "text", label: "Text", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
				{ name: "href", label: "Optional Link", type: "string" },
				{ name: "ctaText", label: "Action Text", type: "string" },
			],
		},
	],
};

const editorialCtaBlock: TinaField = {
	name: "callout",
	label: "Callout",
	type: "object",
	fields: [
		{ name: "text", label: "Text", type: "string" },
		{ name: "link", label: "URL", type: "string" },
	],
};

const editorialShowcaseBlock: TinaField = {
	name: "showcase",
	label: "Showcase",
	type: "object",
	fields: [
		{ name: "eyebrow", label: "Eyebrow", type: "string" },
		{
			name: "title",
			label: "Title",
			type: "string",
			ui: { component: "textarea" },
		},
		{
			name: "mediaType",
			label: "Media Type",
			type: "string",
			options: ["image", "video"],
		},
		{ name: "mediaId", label: "R2 Media Identifier", type: "image" },
		{ name: "imageAlt", label: "Image Alt Text", type: "string" },
		{ name: "placeholderLabel", label: "Placeholder Label", type: "string" },
		{ name: "ctaText", label: "Link Text", type: "string" },
		{ name: "ctaLink", label: "Link URL", type: "string" },
		{ name: "limit", label: "Project Limit (1–3)", type: "number" },
		{ name: "maxVisible", label: "Visible Projects (1–3)", type: "number" },
		{ name: "scrollStep", label: "Slides Per Move (1–3)", type: "number" },
		{
			name: "items",
			label: "Work Items",
			type: "object",
			list: true,
			ui: { itemProps: (item) => ({ label: item?.title }) },
			fields: [
				{ name: "title", label: "Title", type: "string" },
				{ name: "link", label: "URL", type: "string" },
				{ name: "ctaText", label: "Action Text", type: "string" },
				{ name: "mediaId", label: "R2 Media Identifier", type: "image" },
				{ name: "imageAlt", label: "Image Alt Text", type: "string" },
				{
					name: "placeholderLabel",
					label: "Placeholder Label",
					type: "string",
				},
			],
		},
	],
};

const editorialMissionBlock: TinaField = {
	name: "statement",
	label: "Statement",
	type: "object",
	fields: [
		{ name: "label", label: "Label", type: "string" },
		{ name: "content", label: "Content", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
		{
			name: "statement",
			label: "Closing Statement",
			type: "string",
			ui: { component: "textarea" },
		},
		{ name: "mediaId", label: "R2 Media Identifier", type: "image" },
		{ name: "imageAlt", label: "Image Alt Text", type: "string" },
		{ name: "placeholderLabel", label: "Placeholder Label", type: "string" },
	],
};

const editorialCarouselBlock: TinaField = {
	name: "carousel",
	label: "Carousel",
	type: "object",
	fields: [
		{
			type: "object",
			name: "items",
			label: "Carousel Items",
			list: true,
			fields: [
				{ type: "image", name: "mediaId", label: "R2 Media Identifier" },
				{ type: "string", name: "alt", label: "Alt Text" },
				{ type: "string", name: "caption", label: "Caption" },
			],
		},
	],
};

const editorialInstagramBlock: TinaField = {
	name: "feed",
	label: "Instagram",
	type: "object",
	fields: [
		{ name: "title", label: "Title", type: "string" },
		{ name: "description", label: "Description", type: "rich-text", overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
		{
			name: "tag",
			label: "Instagram Tag (Optional)",
			type: "string",
			description: "Enter a tag to filter posts by (e.g. novedades, latrobada)",
		},
		{
			name: "limit",
			label: "Total Limit",
			type: "number",
			description: "Maximum total number of posts to display",
		},
		{
			name: "maxVisible",
			label: "Max Visible Posts",
			type: "number",
			description:
				"Show up to this many posts at once (e.g. 4). If more are available, a horizontal carousel is created.",
		},
		{
			name: "disableLinks",
			label: "Disable Instagram Links",
			type: "boolean",
			description: "Keep post media visible without post or profile links.",
		},
	],
};

const editorialGalleryBlock: TinaField = {
	name: "gallery",
	label: "Gallery",
	type: "object",
	fields: galleryFields,
};
const mediaBlock: TinaField = {
	name: "media",
	label: "Media",
	type: "object",
	fields: [
		{
			type: "string",
			name: "variant",
			label: "Layout",
			options: ["banner", "full"],
		},
		...imageFields,
	],
};

const projectDetailsBlock: TinaField = {
	name: "details",
	label: "Details",
	type: "object",
	fields: [
		{ type: "string", name: "title", label: "Title" },
		{ type: "string", name: "subtitle", label: "Subtitle" },
		{ type: "image", name: "mediaId", label: "R2 Media Identifier" },
		{ type: "string", name: "services", label: "Services" },
		{ type: "string", name: "servicesLabel", label: "Services Label" },
		{ type: "string", name: "category", label: "Category" },
		{ type: "string", name: "categoryLabel", label: "Category Label" },
		{ type: "string", name: "area", label: "Area" },
		{ type: "string", name: "areaLabel", label: "Area Label" },
		{ type: "string", name: "location", label: "Location" },
		{ type: "string", name: "locationLabel", label: "Location Label" },
	],
};

const projectTextBlock: TinaField = {
	...editorialCopyBlock,
	fields: (editorialCopyBlock.fields as TinaField[]).filter(
		(field) => field.name !== "showStar",
	),
};

const projectCollaboratorsBlock: TinaField = {
	name: "credits",
	label: "Credits",
	type: "object",
	fields: [
		{ type: "string", name: "title", label: "Section Title" },
		{
			type: "object",
			name: "list",
			label: "Collaborators",
			list: true,
			fields: [
				{ type: "string", name: "name", label: "Name" },
				{ type: "string", name: "role", label: "Role" },
			],
		},
	],
};

const pageBlocksField: TinaField = {
	type: "object",
	name: "blocks",
	label: "Page Blocks",
	list: true,
	templates: [
		contactFormBlock,
		editorialBannerBlock,
		editorialHeroBlock,
		editorialCopyBlock,
		editorialAccordionBlock,
		editorialRowsBlock,
		editorialCtaBlock,
		editorialShowcaseBlock,
		editorialMissionBlock,
		editorialCarouselBlock,
		editorialInstagramBlock,
		editorialGalleryBlock,
	],
};

const projectBlocksField: TinaField = {
	type: "object",
	name: "blocks",
	label: "Project Blocks",
	list: true,
	templates: [
		mediaBlock,
		projectDetailsBlock,
		projectTextBlock,
		projectCollaboratorsBlock,
		editorialGalleryBlock,
		editorialCarouselBlock,
		editorialInstagramBlock,
	],
};

const homePageFields: TinaField[] = [
	{
		type: "string" as const,
		name: "title",
		label: "Page Title",
		isTitle: true,
		required: true,
	},
	{
		type: "string" as const,
		name: "description",
		label: "Meta Description",
		ui: { component: "textarea" },
	},
	pageChromeFields,
	pageBlocksField,
];

const aboutPageFields: TinaField[] = [
	{
		type: "string" as const,
		name: "title",
		label: "Page Title",
		isTitle: true,
		required: true,
	},
	{
		type: "string" as const,
		name: "description",
		label: "Meta Description",
		ui: { component: "textarea" },
	},
	pageChromeFields,
	pageBlocksField,
];

const servicesPageFields: TinaField[] = [
	{
		type: "string" as const,
		name: "title",
		label: "Page Title",
		isTitle: true,
		required: true,
	},
	{
		type: "string" as const,
		name: "description",
		label: "Meta Description",
		ui: { component: "textarea" },
	},
	pageChromeFields,
	pageBlocksField,
];

const contactPageFields: TinaField[] = [
	{
		type: "string" as const,
		name: "title",
		label: "Page Title",
		isTitle: true,
		required: true,
	},
	{
		type: "string" as const,
		name: "description",
		label: "Meta Description",
		ui: { component: "textarea" },
	},
	pageChromeFields,
	pageBlocksField,
];

const projectFields: TinaField[] = [
	{
		type: "string" as const,
		name: "title",
		label: "Title",
		isTitle: true,
		required: true,
	},
	{
		type: "string" as const,
		name: "description",
		label: "Description",
		ui: { component: "textarea" },
	},
	{ type: "string" as const, name: "slug", label: "URL Slug" },
	{
		type: "datetime" as const,
		name: "publishDate",
		label: "Publish Date",
		required: false,
	},
	{
		type: "datetime" as const,
		name: "completedDate",
		label: "Completed Date",
		required: false,
	},
	{ type: "string" as const, name: "tags", label: "Tags", list: true },
	{
		type: "boolean" as const,
		name: "showTags",
		label: "Show Tags on Projects List",
	},
	{ type: "boolean" as const, name: "featured", label: "Featured" },
	{ type: "boolean" as const, name: "draft", label: "Draft" },
	pageChromeFields,
	projectBlocksField,
];

// ============================================================================
// LEGAL PAGE FIELDS (MDX)
// ============================================================================

const legalPageFields: TinaField[] = [
	{
		type: "string" as const,
		name: "title",
		label: "Title",
		isTitle: true,
		required: true,
	},
	{
		type: "string" as const,
		name: "description",
		label: "Meta Description",
		ui: { component: "textarea" },
	},
	{ type: "datetime" as const, name: "lastUpdated", label: "Last Updated" },
	pageChromeFields,
	{ type: "rich-text" as const, name: "body", label: "Content", isBody: true, overrides: { toolbar: [...SAFE_RICH_TEXT_TOOLBAR] } },
];

// ============================================================================
// TRANSLATIONS FIELDS
// ============================================================================

const translationFields: TinaField[] = [
	{
		type: "object" as const,
		name: "nav",
		label: "Navigation",
		fields: [
			{ name: "social", label: "Social Label", type: "string" },
			{ name: "menu", label: "Menu Label", type: "string" },
			{ name: "letsTalk", label: "Let's Talk", type: "string" },
			{
				name: "links",
				label: "Navigation Links",
				type: "object",
				list: true,
				ui: {
					itemProps: (item) => ({ label: item?.label }),
				},
				fields: [
					{ name: "label", label: "Label", type: "string" },
					{
						name: "href",
						label: "URL Path (include lang prefix if needed, e.g. /es/studio)",
						type: "string",
					},
				],
			},
		],
	},
	{
		type: "object" as const,
		name: "footer",
		label: "Footer",
		fields: [
			{ name: "privacy", label: "Privacy Policy Link", type: "string" },
			{ name: "legal", label: "Legal Notice Link", type: "string" },
			{
				name: "links",
				label: "Navigation Links",
				type: "object",
				list: true,
				ui: {
					itemProps: (item) => ({ label: item?.label }),
				},
				fields: [
					{ name: "label", label: "Label", type: "string" },
					{
						name: "href",
						label: "URL Path (include lang prefix if needed, e.g. /es/studio)",
						type: "string",
					},
				],
			},
			{
				name: "attributions",
				label: "Attributions",
				type: "object",
				list: true,
				required: true,
				ui: { itemProps: (item) => ({ label: item?.label || item?.name || "Attribution" }) },
				fields: [
					{ name: "label", label: "Attribution", type: "string", required: true },
					{ name: "name", label: "Attributtee", type: "string", required: true },
				],
			},
		],
	},
	{
		type: "object" as const,
		name: "contactForm",
		label: "Contact Form",
		fields: [
			{
				name: "inquiryPaths",
				label: "Inquiry Paths",
				type: "object",
				fields: [
					{ name: "heading", label: "Heading", type: "string" },
					{
						name: "situationLabel",
						label: "Business Situation Selector",
						type: "string",
						required: true,
					},
					{
						name: "serviceLabel",
						label: "Desired Service Selector",
						type: "string",
						required: true,
					},
					{
						name: "selectPlaceholder",
						label: "Selector Placeholder",
						type: "string",
						required: true,
					},
					{
						name: "continue",
						label: "Continue Button",
						type: "string",
						required: true,
					},
					{
						name: "paths",
						label: "Paths",
						type: "object",
						list: true,
						ui: { itemProps: (item) => ({ label: item?.title }) },
						fields: [
							{
								name: "value",
								label: "Stable ID",
								type: "string",
								required: true,
							},
							{ name: "title", label: "Title", type: "string", required: true },
							{
								name: "description",
								label: "Description",
								type: "string",
								required: true,
							},
							{
								name: "serviceOptions",
								label: "Services Available for This Situation",
								type: "object",
								list: true,
								ui: { itemProps: (item) => ({ label: item?.label }) },
								fields: [
									{
										name: "value",
										label: "Stable Service ID",
										type: "string",
										required: true,
									},
									{
										name: "label",
										label: "Service Label",
										type: "string",
										required: true,
									},
									{
										name: "description",
										label: "Contextual Service Description",
										type: "string",
										required: true,
									},
								],
							},
							{
								name: "fields",
								label: "Questions",
								type: "object",
								list: true,
								ui: { itemProps: (item) => ({ label: item?.label }) },
								fields: [
									{
										name: "name",
										label: "Stable field name",
										type: "string",
										required: true,
									},
									{
										name: "kind",
										label: "Input kind",
										type: "string",
										required: true,
									},
									{
										name: "label",
										label: "Label",
										type: "string",
										required: true,
									},
									{ name: "required", label: "Required", type: "boolean" },
									{
										name: "options",
										label: "Options",
										type: "object",
										list: true,
										ui: { itemProps: (item) => ({ label: item?.label }) },
										fields: [
											{
												name: "value",
												label: "Stable value",
												type: "string",
												required: true,
											},
											{
												name: "label",
												label: "Label",
												type: "string",
												required: true,
											},
										],
									},
								],
							},
						],
					},
					{
						name: "alternate",
						label: "Different Challenge Intake",
						type: "object",
						fields: [
							{ name: "title", label: "Title", type: "string", required: true },
							{
								name: "description",
								label: "Description",
								type: "string",
								required: true,
							},
							{
								name: "fields",
								label: "Questions",
								type: "object",
								list: true,
								ui: { itemProps: (item) => ({ label: item?.label }) },
								fields: [
									{
										name: "name",
										label: "Stable field name",
										type: "string",
										required: true,
									},
									{
										name: "kind",
										label: "Input kind",
										type: "string",
										required: true,
									},
									{
										name: "label",
										label: "Label",
										type: "string",
										required: true,
									},
									{ name: "required", label: "Required", type: "boolean" },
									{
										name: "options",
										label: "Options",
										type: "object",
										list: true,
										ui: { itemProps: (item) => ({ label: item?.label }) },
										fields: [
											{
												name: "value",
												label: "Stable value",
												type: "string",
												required: true,
											},
											{
												name: "label",
												label: "Label",
												type: "string",
												required: true,
											},
										],
									},
								],
							},
						],
					},
				],
			},
			{ name: "name", label: "Name Field", type: "string" },
			{ name: "company", label: "Company Field", type: "string" },
			{ name: "email", label: "Email Field", type: "string" },
			{ name: "phone", label: "Phone Field", type: "string" },
			{ name: "privacy", label: "Privacy Checkbox", type: "string" },
			{ name: "submit", label: "Submit Button", type: "string" },
			{ name: "sending", label: "Sending Text", type: "string" },
			{ name: "success", label: "Success Message", type: "string" },
			{ name: "error", label: "Error Message", type: "string" },
			{
				name: "turnstileFailed",
				label: "Turnstile Failed Message",
				type: "string",
			},
			{ name: "invalidEmail", label: "Invalid Email Message", type: "string" },
			{
				name: "missingFields",
				label: "Missing Fields Message",
				type: "string",
			},
			{
				name: "invalidSelection",
				label: "Invalid Selection Message",
				type: "string",
				required: true,
			},
			{ name: "invalidFile", label: "Invalid File Message", type: "string" },
		],
	},
	{
		type: "object" as const,
		name: "projects",
		label: "Projects Page",
		fields: [
			{ name: "title", label: "Page Title", type: "string", required: true },
			{ name: "description", label: "Meta Description", type: "string" },
			{ name: "heading", label: "Heading", type: "string" },
			pageChromeFields,
		],
	},
	{
		type: "object" as const,
		name: "accessibility",
		label: "Accessibility",
		fields: [
			{ name: "skipToContent", label: "Skip to Content", type: "string" },
			{ name: "selectLanguage", label: "Select Language", type: "string" },
			{ name: "toggleMenu", label: "Toggle Menu", type: "string" },
			{ name: "closeMenu", label: "Close Menu", type: "string" },
			{ name: "previousSlide", label: "Previous Slide", type: "string" },
			{ name: "nextSlide", label: "Next Slide", type: "string" },
			{ name: "goToSlide", label: "Go to Slide", type: "string" },
		],
	},
];

// PROJECT FIELDS (Replaced with Blocks)

function localeFromDocument(document: {
	_sys: { breadcrumbs?: string[]; path?: string };
}) {
	return (
		document._sys.breadcrumbs?.[0] ||
		document._sys.path?.split("/").at(-2) ||
		"es"
	);
}

// ============================================================================
// TINA CONFIG
// TinaCloud schema deployment source: senshac-web/tina/config.ts
// ============================================================================

const localContentPath = process.env.TINA_LOCAL_CONTENT_PATH;

export default defineConfig({
	branch: process.env.TINA_BRANCH || process.env.CF_PAGES_BRANCH || "main",
	clientId: process.env.TINA_CLIENT_ID || "",
	token: process.env.TINA_TOKEN || "",
	// Set only for local/CI runs with an explicit sibling content checkout.
	...(localContentPath ? { localContentPath } : {}),

	build: {
		outputFolder: "admin",
		publicFolder: "public",
	},

	media: {
		loadCustomStore: async () => {
			const { TinaCloudS3MediaStore } = await import("next-tinacms-s3");
			return TinaCloudS3MediaStore;
		},
	},

	schema: {
		collections: [

			// ========================================
			// PAGE SINGLETONS (JSON)
			// ========================================
			{
				name: "home",
				label: "Pages · Home",
				path: "pages",
				format: "json",
				match: { include: "*/home" },
				fields: homePageFields,
				ui: {
					allowedActions: { create: false, delete: false },
					router: ({ document }) => `/${localeFromDocument(document)}/`,
				},
			},
			{
				name: "about",
				label: "Pages · Studio",
				path: "pages",
				format: "json",
				match: { include: "*/about" },
				fields: aboutPageFields,
				ui: {
					allowedActions: { create: false, delete: false },
					router: ({ document }) => `/${localeFromDocument(document)}/studio`,
				},
			},
			{
				name: "services",
				label: "Pages · Methods",
				path: "pages",
				format: "json",
				match: { include: "*/services" },
				fields: servicesPageFields,
				ui: {
					allowedActions: { create: false, delete: false },
					router: ({ document }) => `/${localeFromDocument(document)}/methods`,
				},
			},
			{
				name: "contact",
				label: "Pages · Contact",
				path: "pages",
				format: "json",
				match: { include: "*/contact" },
				fields: contactPageFields,
				ui: {
					allowedActions: { create: false, delete: false },
					router: ({ document }) => `/${localeFromDocument(document)}/contact`,
				},
			},

			// ========================================
			// LEGAL PAGES (MDX)
			// ========================================
			{
				name: "legal",
				label: "Pages · Legal",
				path: "legal",
				format: "mdx",
				fields: legalPageFields,
				ui: {
					router: ({ document }) =>
						`/${localeFromDocument(document)}/${document._sys.filename}`,
				},
			},

			// ========================================
			// PROJECTS (JSON - rigid layout)
			// ========================================
			{
				name: "projects",
				label: "Portfolio · Projects",
				path: "projects",
				format: "json",
				fields: projectFields,
				defaultItem: () => {
					return {
						title: "New Project",
						description: "",
						slug: "new-project",
						publishDate: new Date().toISOString(),
						tags: [],
						showTags: true,
						featured: false,
						draft: true,
						blocks: [
							{ _template: "media", variant: "banner" },
							{ _template: "details", title: "New Project" },
							{ _template: "text", variant: "brief", title: "BRIEF", body: "" },
							{
								_template: "text",
								variant: "concept",
								title: "CONCEPTO",
								text: "",
							},
							{
								_template: "text",
								variant: "strategy",
								title: "ESTRATEGIA",
								text: "",
							},
							{
								_template: "credits",
								title: "COLABORADORES",
								list: [],
							},
							{ _template: "media", variant: "full" },
						],
					};
				},
				ui: {
					router: ({ document }) =>
						`/${localeFromDocument(document)}/works/${document._sys.filename}`,
					filename: {
						slugify: (values) =>
							values?.slug ||
							values?.title
								?.toLowerCase()
								.replace(/\s+/g, "-")
								.replace(/[^a-z0-9-]/g, "") ||
							"untitled",
					},
				},
			},

			// ========================================
			// GLOBAL SETTINGS
			// ========================================
			{
				name: "siteConfig",
				label: "Site Settings",
				path: "config",
				format: "json",
				match: { include: "site" },
				fields: siteConfigFields,
				ui: {
					allowedActions: { create: false, delete: false },
					global: true,
				},
			},

			// ========================================
			// TRANSLATIONS
			// ========================================
			{
				name: "translations",
				label: "Translations",
				path: "translations",
				format: "json",
				fields: translationFields,
				ui: {
					allowedActions: { create: false, delete: false },
					global: true,
				},
			},
		],
	},
});

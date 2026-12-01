import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const showcase = await readFile(
	new URL("../src/components/sections/editorial/Showcase.astro", import.meta.url),
	"utf8",
);
const blocks = await readFile(new URL("../src/components/BlocksRenderer.astro", import.meta.url), "utf8");
const works = await readFile(new URL("../src/pages/[lang]/works/index.astro", import.meta.url), "utf8");

test("carousel image overlay is hidden by default and has a full-bleed scrim with an inset rule", () => {
	const header = showcase.match(/\.showcase-project-carousel__overlay\s*\{([^}]+)\}/s)?.[1];
	const scrim = showcase.match(/\.showcase-project-carousel__slide::before\s*\{([^}]+)\}/s)?.[1];
	const rule = showcase.match(/\.showcase-project-carousel__overlay::after\s*\{([^}]+)\}/s)?.[1];
	assert.ok(header?.includes("opacity: 0"));
	assert.ok(header?.includes("inset: 0"));
	assert.ok(scrim?.includes("inset: 0"));
	assert.ok(scrim?.includes("background: rgba(0, 0, 0, 0.58)"));
	assert.ok(rule?.includes("border-bottom: 1px solid #fff"));
	assert.ok(rule?.includes("grid-row: 3"));
	assert.ok(showcase.includes("data-overlay-pinned=\"true\""));
	assert.ok(showcase.includes("aria-expanded=\"false\""));
	assert.match(showcase, /enableProjectOverlayTouch[\s\S]*event\.preventDefault\(\)/);
});

test("mobile carousel headers wrap long titles and allow four readable description lines", () => {
	const mobile = showcase.match(/@media \(max-width: 47\.999rem\)\s*\{([\s\S]*?)\n  \}/)?.[1];
	assert.ok(mobile?.includes(".showcase-project-carousel__meta"));
	assert.ok(mobile?.includes("white-space: normal"));
	assert.ok(mobile?.includes("-webkit-line-clamp: 4"));
	assert.match(showcase, /\.showcase-project-carousel__description\s*\{[^}]*overflow-wrap: anywhere/s);
});

test("project gallery images use meaningful alt captions and clear default full-image overlays", () => {
	const gallery = blocks.match(/\.project-gallery__item::before\s*\{([^}]+)\}/s)?.[1];
	const caption = blocks.match(/\.project-gallery__caption\s*\{([^}]+)\}/s)?.[1];
	assert.match(blocks, /typeof img\.alt === "string" && img\.alt\.trim\(\)/);
	assert.match(blocks, /<figcaption class="project-gallery__caption">\{img\.alt\}<\/figcaption>/);
	assert.ok(gallery?.includes("inset: 0"));
	assert.ok(gallery?.includes("opacity: 0"));
	assert.ok(caption?.includes("opacity: 0"));
	assert.match(blocks, /\.project-gallery__item:focus-visible::before/);
	assert.match(blocks, /\.project-gallery__item\[data-overlay-pinned="true"\]::before/);
	assert.match(blocks, /\.project-gallery__caption\s*\{[^}]*overflow-wrap: anywhere/s);
});

test("works index overlays are hidden by default with a full-width scrim and inset header rule", () => {
	const scrim = works.match(/\.works-index__surface::before\s*\{([^}]+)\}/s)?.[1];
	const overlay = works.match(/\.works-index__overlay\s*\{([^}]+)\}/s)?.[1];
	const bar = works.match(/\.works-index__overlay-bar\s*\{([^}]+)\}/s)?.[1];
	assert.ok(scrim?.includes("inset: 0"));
	assert.ok(scrim?.includes("opacity: 0"));
	assert.ok(overlay?.includes("inset: 0"));
	assert.ok(overlay?.includes("opacity: 0"));
	assert.ok(bar?.includes("border-bottom: 1px solid rgba(255, 255, 255, 0.85)"));
	assert.match(works, /\.works-index__surface:focus-visible \.works-index__overlay/);
	assert.match(works, /\.works-index__surface\[data-overlay-pinned="true"\]::before/);
	const mobile = works.match(/@media \(max-width: 47\.99rem\)\s*\{([\s\S]*?)\n\}/)?.[1];
	assert.ok(mobile?.includes("grid-template-columns: minmax(0, 1fr)"));
	assert.ok(mobile?.includes("max-width: none"));
	assert.match(works, /\.works-index__overlay-description\s*\{[^}]*overflow-wrap: anywhere/s);
});

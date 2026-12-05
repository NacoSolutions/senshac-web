import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const showcase = await readFile(
	new URL("../src/components/sections/editorial/Showcase.astro", import.meta.url),
	"utf8",
);
const sharedControls = await readFile(new URL("../src/components/sections/editorial/CarouselControls.astro", import.meta.url), "utf8");
const blocks = await readFile(new URL("../src/components/BlocksRenderer.astro", import.meta.url), "utf8");
const works = await readFile(new URL("../src/pages/[lang]/works/index.astro", import.meta.url), "utf8");

test("carousel image overlay shows only the title over a full-bleed scrim", () => {
	const header = showcase.match(/\.showcase-project-carousel__overlay\s*\{([^}]+)\}/s)?.[1];
	const scrim = showcase.match(/\.showcase-project-carousel__slide::before\s*\{([^}]+)\}/s)?.[1];
	const overlay = showcase.match(/<div class="showcase-project-carousel__overlay">([\s\S]*?)<\/div>/)?.[1];
	assert.ok(header?.includes("opacity: 0"));
	assert.ok(header?.includes("inset: 0"));
	assert.ok(scrim?.includes("inset: 0"));
	assert.ok(scrim?.includes("background: rgba(0, 0, 0, 0.58)"));
	assert.ok(overlay?.includes("<h3>{slide.title}</h3>"));
	assert.ok(!overlay?.includes("slide.description"));
	assert.ok(!showcase.includes(".showcase-project-carousel__overlay::after"));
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

test("project gallery blocks use the shared accessible carousel and preserve editorial image data", async () => {
	const carousel = await readFile(new URL("../src/components/sections/editorial/Carousel.astro", import.meta.url), "utf8");
	assert.match(blocks, /template === 'gallery'[\s\S]*<EditorialCarousel items=\{block\.images\.map/);
	assert.match(blocks, /mediaId: img\.mediaId, alt: img\.alt, caption: img\.alt/);
	assert.match(carousel, /aria-roledescription="carousel"/);
	assert.match(carousel, /x-bind:aria-hidden=\{`current !== \$\{index\}`\}/);
	assert.match(carousel, /@keydown\.left\.prevent="prev"/);
	assert.match(carousel, /@keydown\.right\.prevent="next"/);
	assert.match(carousel, /previousDisabled="current === 0"/);
	assert.match(carousel, /nextDisabled="current === total - 1"/);
	assert.match(carousel, /<CarouselControls/);
	assert.match(carousel, /prefers-reduced-motion/);
});

test("works index overlays are hidden by default with a full-width scrim and inset header rule", () => {
	const scrim = works.match(/\.works-index__carousel-slides::before\s*\{([^}]+)\}/s)?.[1];
	const overlay = works.match(/\.works-index__overlay\s*\{([^}]+)\}/s)?.[1];
	const bar = works.match(/\.works-index__overlay-bar\s*\{([^}]+)\}/s)?.[1];
	assert.ok(scrim?.includes("inset: 0"));
	assert.ok(scrim?.includes("opacity: 0"));
	assert.ok(overlay?.includes("inset: 0"));
	assert.ok(overlay?.includes("opacity: 0"));
	assert.ok(bar?.includes("border-bottom: 1px solid rgba(255, 255, 255, 0.85)"));
	assert.match(works, /\.works-index__carousel:focus-visible \.works-index__overlay/);
	assert.match(works, /\.works-index__carousel-slides::before/);
	assert.match(works, /\.works-index__surface:not\(\.works-index__carousel\)\[data-overlay-pinned="true"\]::before/);
	assert.match(works, /\.works-index__surface\[data-overlay-pinned="true"\] \.works-index__overlay/);
	const mobile = works.match(/@media \(max-width: 47\.99rem\)\s*\{([\s\S]*?)\n\}/)?.[1];
	assert.ok(mobile?.includes("grid-template-columns: minmax(0, 1fr)"));
	assert.ok(mobile?.includes("max-width: none"));
	assert.match(works, /\.works-index__overlay-description\s*\{[^}]*overflow-wrap: anywhere/s);
	assert.match(works, /class="i-lucide-arrow-left h-5 w-5"/);
	assert.match(works, /class="i-lucide-arrow-right h-5 w-5"/);
	assert.match(works, /\.works-index__overlay\s*\{[^}]*padding: clamp\(1rem, 3vw, 2rem\)/s);
	assert.match(works, /font-size: 0\.8125rem/);
	assert.match(works, /font-size: clamp\(1rem, 1\.35vw, 1\.25rem\)/);
});

test("home showcase carousel controls use paired arrows below media with shared state cues", () => {
	const controls = showcase.match(/\.showcase-project-carousel__controls\s*\{([^}]+)\}/s)?.[1];
	assert.ok(controls?.includes("justify-content: center"));
	assert.ok(controls?.includes("padding-top: 0.5rem"));
	assert.match(showcase, /<CarouselControls class="showcase-project-carousel__controls"/);
	assert.match(sharedControls, /width: 2\.75rem/);
	assert.match(sharedControls, /height: 2\.75rem/);
	assert.match(sharedControls, /background: transparent/);
	assert.match(sharedControls, /color: #000/);
	assert.match(sharedControls, /color: #9ca3af/);
	assert.match(sharedControls, /:focus-visible/);
	assert.match(sharedControls, /i-lucide-arrow-left h-5 w-5/);
	assert.match(sharedControls, /i-lucide-arrow-right h-5 w-5/);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const works = await readFile(
	new URL("../src/pages/[lang]/works/index.astro", import.meta.url),
	"utf8",
);

test("works page models full and split blocks with mini-carousel, video slot, hero links, and R2Picture", () => {
	assert.match(works, /import R2Picture from "\.\.\/\.\.\/\.\.\/components\/R2Picture\.astro";/);
	assert.match(works, /mediaSlot="content"/);
	assert.match(works, /class="w-full h-full object-cover"/);

	// Two explicit block types
	assert.match(works, /interface FullBlock\b/);
	assert.match(works, /interface SplitBlock\b/);
	assert.match(works, /data-works-block="full"/);
	assert.match(works, /data-works-block="split-hero"/);
	assert.match(works, /data-works-block="split-small"/);
	assert.match(works, /class:list=\{\[[\s\S]*?"works-index__card--small"[\s\S]*?\]\}[\s\S]*?data-works-block="split-small"/);
	assert.match(works, /@media \(max-width: 47\.99rem\)[\s\S]*?\.works-index__card--small[\s\S]*?display: none/);

	// Mini-carousel support and localized controls
	assert.match(works, /data-works-mini-carousel/);
	assert.match(works, /data-carousel-prev/);
	assert.match(works, /data-carousel-next/);
	assert.match(works, /data-carousel-prev[\s\S]*?disabled/);
	assert.match(works, /current === total - 1/);
	assert.match(works, /\.works-index__carousel-slides\s*\{[^}]*height: 100%/s);
	assert.match(works, /\.works-index__carousel-controls\s*\{[^}]*position: absolute/);
	assert.match(works, /width: 2\.75rem/);
	assert.doesNotMatch(works, /data-carousel-dot|carousel-dots/);
	assert.match(works, /<script is:inline data-astro-rerun>/);
	assert.match(works, /window\.__worksOverlayTouchRegistered/);
	assert.match(works, /class="i-lucide-arrow-left h-5 w-5"/);
	assert.match(works, /class="i-lucide-arrow-right h-5 w-5"/);
	for (const label of [
		"Imagen anterior",
		"Imatge anterior",
		"Previous image",
		"Imagen siguiente",
		"Imatge següent",
		"Next image",
	]) {
		assert.ok(works.includes(label), `missing localized carousel label ${label}`);
	}

	// Video slot support on split small side
	assert.match(works, /videoUrl\?: string/);
	assert.match(
		works,
		/<video[\s\S]*?autoplay[\s\S]*?muted[\s\S]*?loop[\s\S]*?playsinline[\s\S]*?preload="metadata"[\s\S]*?poster=\{block\.small\.posterUrl\}/,
	);

	// All 6 projects link to /{lang}/works/{slug} from full or split hero
	assert.match(works, /`\/\$\{lang\}\/works\/\$\{block\.slug\}`/);
	assert.match(works, /`\/\$\{lang\}\/works\/\$\{block\.hero\.slug\}`/);
	for (const slug of [
		'slug: "calma"',
		'slug: "doley"',
		'slug: "cinquanta-nou"',
		'slug: "o-optica"',
		'slug: "rude"',
		'slug: "la-trobada"',
	]) {
		assert.ok(works.includes(slug), `missing hero project ${slug}`);
	}

	// All 18 live media IDs (index + carousel detail slides)
	for (const mediaId of [
		"projects/index/calma-hero",
		"projects/index/doley-desk",
		"projects/doley/intro-detail",
		"projects/doley/material-01-stucco",
		"projects/doley/material-05-terrazzo",
		"projects/doley/storefront-night",
		"projects/index/doley-salon",
		"projects/index/cinquanta-nou-main",
		"projects/index/cinquanta-nou-carta",
		"projects/index/o-optica-sketch",
		"projects/index/rude-identity",
		"projects/index/rude-store",
		"projects/index/la-trobada-bar",
		"projects/index/la-trobada-carta",
		"projects/la-trobada/intro-ceramic",
		"projects/la-trobada/concept-materials",
		"projects/la-trobada/celosia-materials",
		"projects/la-trobada/strategy-bar",
	]) {
		assert.ok(works.includes(mediaId), `missing mediaId ${mediaId}`);
	}

	// Responsive 12-column desktop grid, 1-column mobile stack, and 88vw header/footer rail
	assert.match(
		works,
		/\.works-index__list\s*\{[^}]*grid-template-columns:\s*repeat\(12,\s*minmax\(0,\s*1fr\)\)/s,
	);
	assert.match(
		works,
		/@media \(max-width: 47\.99rem\)\s*\{[\s\S]*?\.works-index__list\s*\{[^}]*grid-template-columns:\s*1fr/s,
	);
	assert.match(
		works,
		/:global\(body:has\(\.works-index\) header \.editorial-shell\)/,
	);
});

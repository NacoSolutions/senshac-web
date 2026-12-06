import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const [contentSchema, tinaSchema, rows] = await Promise.all([
	readFile(new URL("../src/content.config.ts", import.meta.url), "utf8"),
	readFile(new URL("../tina/config.ts", import.meta.url), "utf8"),
	readFile(
		new URL("../src/components/sections/editorial/Rows.astro", import.meta.url),
		"utf8",
	),
]);

test("phase-scroll remains an editable generic list variant", () => {
	assert.match(contentSchema, /list: \[[^\]]*"variant"[^\]]*"mediaId"/);
	assert.match(contentSchema, /"number", "title", "text", "href", "ctaText"/);
	assert.match(tinaSchema, /name: "variant"[\s\S]*?options: \["default", "phase-scroll"\]/);
	assert.match(tinaSchema, /name: "number", label: "Number", type: "string"/);
});

test("phase-scroll renders an accessible horizontal image-and-card rail", () => {
	assert.match(rows, /variant === "phase-scroll"/);
	assert.match(rows, /MediaPlaceholder/);
	assert.match(rows, /data-phase-track/);
	assert.match(rows, /role="region"/);
	assert.match(rows, /<CarouselControls class="editorial-phase-scroll__controls"[\s\S]*previousLabel=\{previousSlideLabel\}/);
	assert.match(rows, /nextLabel=\{nextSlideLabel\}/);
	assert.match(rows, /\.editorial-phase-scroll__carousel\s*\{[^}]*border-top:\s*1px solid #111/s);
	assert.doesNotMatch(rows, /\.editorial-phase-scroll__layout::before/);
	assert.doesNotMatch(rows, /\.editorial-phase-scroll__layout::after/);
	assert.doesNotMatch(rows, /\.editorial-phase-scroll__number::after/);
	assert.match(rows, /font-family:\s*var\(--site-font-body[^;]*\);\s*font-weight:\s*600/);
	assert.match(rows, /tinaField\(tinaData\.items\[index\], "number"\)/);
});

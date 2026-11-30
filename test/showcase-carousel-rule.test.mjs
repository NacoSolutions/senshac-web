import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const showcase = await readFile(
	new URL("../src/components/sections/editorial/Showcase.astro", import.meta.url),
	"utf8",
);

test("carousel header has inset margins, a bottom rule, and a top-down scrim", () => {
	const header = showcase.match(/\.showcase-project-carousel__overlay\s*\{([^}]+)\}/s)?.[1];
	assert.ok(!showcase.includes(".showcase-project-carousel__slide::before"));
	assert.ok(header?.includes("border-bottom: 1px solid #fff"));
	assert.ok(header?.includes("linear-gradient(180deg, rgba(0, 0, 0, 0.58) 0%, rgba(0, 0, 0, 0.24) 65%, rgba(0, 0, 0, 0) 100%)"));
	assert.ok(!header?.includes("border-top"));
	assert.ok(header?.includes("inset: clamp(1rem, 3vw, 2rem) clamp(1rem, 3vw, 2rem) auto"));
});

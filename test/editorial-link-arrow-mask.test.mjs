import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const unoConfig = await read("../uno.config.ts");
const cta = await read("../src/components/sections/editorial/Cta.astro");
const hero = await read("../src/components/sections/editorial/Hero.astro");
const rows = await read("../src/components/sections/editorial/Rows.astro");
const showcase = await read("../src/components/sections/editorial/Showcase.astro");

test("editorial-link uses a valid base64 SVG arrow mask instead of unencoded utf8 SVG", () => {
	assert.doesNotMatch(unoConfig, /data:image\/svg\+xml;utf8/);

	const match = unoConfig.match(/EDITORIAL_LINK_ARROW_SVG_BASE64\s*=\s*"([A-Za-z0-9+/=]+)"/);
	assert.ok(match, "expected EDITORIAL_LINK_ARROW_SVG_BASE64 constant in uno.config.ts");

	const decoded = Buffer.from(match[1], "base64").toString("utf8");
	assert.match(decoded, /^<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
	assert.match(decoded, /stroke="#000"/);
	assert.match(decoded, /M7 17L17 7/);
	assert.match(decoded, /M7 7h10v10/);

	assert.match(unoConfig, /"mask-image":\s*`url\("data:image\/svg\+xml;base64,\$\{EDITORIAL_LINK_ARROW_SVG_BASE64\}"\)`/);
	assert.match(unoConfig, /"-webkit-mask-image":\s*`url\("data:image\/svg\+xml;base64,\$\{EDITORIAL_LINK_ARROW_SVG_BASE64\}"\)`/);
	assert.match(unoConfig, /after:editorial-link-arrow-mask/);
});

test("editorial-link CTAs strip trailing unicode arrows and Hero suppresses ::after", () => {
	assert.match(rows, /stripTrailingArrow\(item\.ctaText\)/);
	assert.match(showcase, /stripTrailingArrow\(item\.ctaText\)/);
	assert.match(showcase, /stripTrailingArrow\(ctaText\)/);
	assert.match(cta, /stripTrailingArrow\(text\)/);
	assert.match(hero, /&::after\s*\{\s*display:\s*none;\s*content:\s*none;\s*\}/s);
});

test("Cta.astro uses the base64 editorial-link-arrow-mask rule with no unencoded utf8 SVG mask", () => {
	assert.doesNotMatch(cta, /data:image\/svg\+xml;utf8,/);
	assert.match(cta, /after:shrink-0\s+after:bg-current\s+after:editorial-link-arrow-mask/);
});

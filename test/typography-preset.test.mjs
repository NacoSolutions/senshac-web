import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { DEFAULT_TYPOGRAPHY_PRESET, TYPOGRAPHY_PRESETS, resolveTypographyPreset } from "../src/utils/typography.mjs";
import { TYPOGRAPHY_PRESET_OPTIONS } from "../src/utils/typography.mjs";

test("the approved font pairings are finite and preserve the current default", () => {
	assert.deepEqual(Object.keys(TYPOGRAPHY_PRESETS), ["senshac", "sinteca", "editorial"]);
	assert.deepEqual(TYPOGRAPHY_PRESETS.senshac, { body: "Sinteca", display: "Jozsika" });
	assert.deepEqual(TYPOGRAPHY_PRESETS.sinteca, { body: "Sinteca", display: "Sinteca" });
	assert.deepEqual(TYPOGRAPHY_PRESETS.editorial, { body: "Jozsika", display: "Sinteca" });
	assert.equal(DEFAULT_TYPOGRAPHY_PRESET, "senshac");
});

test("missing or unknown preset values resolve to the current Senshac pairing", () => {
	for (const value of [undefined, null, "", "toString", "Comic Sans"]) {
		assert.equal(resolveTypographyPreset(value), "senshac");
	}
	assert.equal(resolveTypographyPreset("editorial"), "editorial");
});


test("Tina exposes the approved sitewide preset choices with editor guidance", async () => {
	const config = await readFile(new URL("../tina/config.ts", import.meta.url), "utf8");
	const runtimeSchema = await readFile(new URL("../src/content.config.ts", import.meta.url), "utf8");
	assert.match(config, /name: "typography"/);
	assert.match(config, /label: "Typography"/);
	assert.match(config, /options: \[\.\.\.TYPOGRAPHY_PRESET_OPTIONS\]/);
	assert.match(config, /ui:\s*\{\s*defaultValue:\s*DEFAULT_TYPOGRAPHY_PRESET\s*\}/s);
	assert.match(runtimeSchema, /preset:\s*typographyPreset\.default\(DEFAULT_TYPOGRAPHY_PRESET\)/);
	assert.match(runtimeSchema, /\.default\(\{\s*preset:\s*DEFAULT_TYPOGRAPHY_PRESET\s*\}\)/);
	assert.deepEqual(TYPOGRAPHY_PRESET_OPTIONS.map(({ value }) => value), Object.keys(TYPOGRAPHY_PRESETS));
	assert.ok(TYPOGRAPHY_PRESET_OPTIONS.every(({ label }) => label.length > 10));
});


test("all Tina rich-text fields use the supported safe toolbar", async () => {
	const config = await readFile(new URL("../tina/config.ts", import.meta.url), "utf8");
	const richTextFields = config.match(/type:\s*"rich-text"/g) ?? [];
	const configuredToolbars = config.match(/overrides:\s*\{\s*toolbar:\s*\[\.\.\.SAFE_RICH_TEXT_TOOLBAR\]\s*\}/g) ?? [];
	assert.ok(richTextFields.length > 0);
	assert.equal(configuredToolbars.length, richTextFields.length);
	assert.match(config, /SAFE_RICH_TEXT_TOOLBAR = \["heading", "bold", "italic", "strikethrough", "link", "ul", "ol", "quote"\] as const/);
});


test("both layouts use the normalized site preset and shared font-role tokens", async () => {
	const [base, legacy, theme, global] = await Promise.all([
		readFile(new URL("../src/layouts/Base.astro", import.meta.url), "utf8"),
		readFile(new URL("../src/layouts/BaseLayout.astro", import.meta.url), "utf8"),
		readFile(new URL("../src/styles/typography.css", import.meta.url), "utf8"),
		readFile(new URL("../src/styles/global.css", import.meta.url), "utf8"),
	]);
	assert.match(base, /data-typography-preset=\{typographyPreset\}/);
	assert.match(legacy, /data-typography-preset=\{typographyPreset\}/);
	assert.match(theme, /data-typography-preset="sinteca"/);
	assert.match(theme, /data-typography-preset="editorial"/);
	assert.match(global, /font-family:\s*var\(--site-font-body/);
	assert.match(global, /font-family:\s*var\(--site-font-display/);
});

test("the strict scale is active and the balanced scale remains documented", async () => {
	const css = await readFile(new URL("../src/styles/typography.css", import.meta.url), "utf8");
	const reference = await readFile(new URL("../docs/typography-scale-reference.md", import.meta.url), "utf8");
	assert.match(css, /--type-body:\s*clamp\(1\.125rem,\s*1\.8vw,\s*1\.625rem\)/);
	assert.match(reference, /Option 1\.A \(saved reference\)/);
	assert.match(reference, /--type-body:\s*clamp\(1\.125rem, 1\.3vw, 1\.25rem\)/);
});

test("global editorial motion tokens and page transitions honor reduced motion", async () => {
	const global = await readFile(new URL("../src/styles/global.css", import.meta.url), "utf8");
	for (const token of [
		"--duration-overlay: 380ms",
		"--duration-expand: 480ms",
		"--duration-page: 600ms",
		"--duration-carousel: 650ms",
		"--duration-reveal: 950ms",
	]) assert.ok(global.includes(token), token);
	assert.match(global, /body > div > header,[\s\S]*?view-transition-name:\s*site-header/);
	assert.match(global, /main#main\s*\{\s*view-transition-name:\s*main-content/s);
	assert.match(global, /::view-transition-old\(main-content\)\s*\{\s*animation:\s*senshac-page-out 280ms var\(--site-ease\) both/s);
	assert.match(global, /::view-transition-new\(main-content\)\s*\{\s*animation:\s*senshac-page-in var\(--duration-page, 600ms\) var\(--site-ease\) 90ms both/s);
	assert.match(global, /::view-transition-old\(\*\),[\s\S]*?::view-transition-new\(\*\)\s*\{\s*animation:\s*none !important/s);
	assert.match(global, /data-astro-transition-fallback="old"\] main#main/);
	assert.match(global, /data-astro-transition-fallback="new"\] main#main/);
});

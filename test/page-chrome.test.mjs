import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { resolvePageChrome } from "../src/utils/page-chrome.mjs";

test("page chrome overrides global appearance and behavior per element", () => {
	const globalChrome = {
		header: { mode: "fixed", atFinal: "opaque-light", scrolling: "transparent-adaptive" },
		footer: { mode: "scrolling", atFinal: "opaque-dark", scrolling: "opaque-dark" },
	};
	const pageChrome = {
		header: { style: "default", mode: "scrolling", scrolling: "opaque-light" },
	};

	assert.deepEqual(resolvePageChrome(globalChrome, pageChrome), {
		header: { style: "default", mode: "scrolling", atFinal: "opaque-light", scrolling: "opaque-light" },
		footer: globalChrome.footer,
	});
});

test("page chrome keeps global settings when page overrides are absent", () => {
	const globalChrome = {
		header: { mode: "fixed", atFinal: "opaque-light", scrolling: "transparent-adaptive" },
		footer: { mode: "scrolling", atFinal: "opaque-dark", scrolling: "opaque-dark" },
	};

	assert.deepEqual(resolvePageChrome(globalChrome), globalChrome);
});

test("chrome separators appear only in transparent appearance states", async () => {
	const header = await readFile(new URL("../src/components/Header.astro", import.meta.url), "utf8");
	const footer = await readFile(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
	const transparentClasses = ["transparent-adaptive", "transparent-light", "transparent-dark"];
	const opaqueClasses = ["opaque-light", "opaque-dark"];

	for (const appearance of transparentClasses) {
		assert.match(header, new RegExp(`"${appearance}": "bg-transparent[^\\n]*border-b`));
		assert.match(footer, new RegExp(`"${appearance}": "bg-transparent[^\\n]*border-t`));
	}
	for (const appearance of opaqueClasses) {
		const headerClass = header.match(new RegExp(`"${appearance}": "([^\\"]+)"`))?.[1] ?? "";
		const footerClass = footer.match(new RegExp(`"${appearance}": "([^\\"]+)"`))?.[1] ?? "";
		if (appearance === "opaque-light") {
			assert.equal(headerClass, "bg-white/95 text-gray-900 backdrop-blur-sm border-b border-gray-100");
			assert.equal(footerClass, "bg-white text-gray-900");
		} else {
			assert.equal(headerClass, "bg-black/95 text-white backdrop-blur-sm border-b border-white/20");
			assert.equal(footerClass, "bg-black text-white");
		}
	}
	assert.match(header, /border-white\/22/);
	assert.match(footer, /border-white\/22/);
});

test("page overrides reach both Tina chrome islands and every editorial route", async () => {
	const layout = await readFile(new URL("../src/layouts/Base.astro", import.meta.url), "utf8");
	const islands = await readFile(new URL("../src/lib/tina-islands.ts", import.meta.url), "utf8");
	assert.match(layout, /pageChrome:\s*pageChromeParam/);
	assert.equal((layout.match(/pageChrome:\s*pageChromeParam/g) ?? []).length, 2);
	assert.equal((islands.match(/resolvePageChrome\(data\?\.site\?\.data\?\.siteConfig\?\.chrome/g) ?? []).length, 2);

	for (const route of [
		"../src/pages/[lang]/index.astro",
		"../src/pages/[lang]/studio.astro",
		"../src/pages/[lang]/methods.astro",
		"../src/pages/[lang]/contact.astro",
		"../src/pages/[lang]/works/[slug].astro",
		"../src/pages/[lang]/works/index.astro",
		"../src/pages/[lang]/privacy-policy.astro",
		"../src/pages/[lang]/legal-notice.astro",
	]) {
		assert.match(await readFile(new URL(route, import.meta.url), "utf8"), /pageChrome=/, route);
	}
});

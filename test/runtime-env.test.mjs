import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const apiRouteFiles = [
	"../src/pages/[lang]/api/contact.ts",
	"../src/pages/api/inquiry.ts",
];

test("API routes never access removed Astro locals.runtime on @astrojs/cloudflare v13", () => {
	for (const relPath of apiRouteFiles) {
		const source = readFileSync(new URL(relPath, import.meta.url), "utf8");
		assert.doesNotMatch(
			source,
			/\blocals\b[\s\S]{0,120}\.runtime\b/,
			`${relPath} must not access locals.runtime (removed in @astrojs/cloudflare v13)`,
		);
		assert.doesNotMatch(
			source,
			/\?\.\s*runtime\b/,
			`${relPath} must not access ?.runtime (throws in @astrojs/cloudflare v13)`,
		);
		assert.match(
			source,
			/\bgetRuntimeEnv\b/,
			`${relPath} should read Cloudflare Workers secrets via getRuntimeEnv()`,
		);
	}
});

test("runtime-env helper imports cloudflare:workers env", () => {
	const helperSource = readFileSync(
		new URL("../src/utils/runtime-env.ts", import.meta.url),
		"utf8",
	);
	assert.match(
		helperSource,
		/import\s+\{[^}]*\benv\b[^}]*\}\s+from\s+["']cloudflare:workers["']/,
	);
});

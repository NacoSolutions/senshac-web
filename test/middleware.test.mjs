import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { appendResponseHeader } from "../src/utils/middleware-response.mjs";

const middlewareSource = readFileSync(
	new URL("../src/middleware.ts", import.meta.url),
	"utf8",
);

test("middleware never passes context.request to new Request() unconditionally", () => {
	assert.doesNotMatch(
		middlewareSource,
		/new\s+Request\s*\(\s*[^,]+,\s*context\.request\s*\)/,
		"Passing context.request to new Request() locks/consumes POST body streams on Cloudflare Workers",
	);

	const cacheGuardIndex = middlewareSource.indexOf(
		"if (canUseEdgeCache && edgeCache)",
	);
	const cacheKeyIndex = middlewareSource.indexOf("edgeCacheKey = new Request(");
	assert.ok(cacheGuardIndex > -1, "Expected canUseEdgeCache && edgeCache guard");
	assert.ok(
		cacheKeyIndex > cacheGuardIndex,
		"edgeCacheKey must only be constructed inside the canUseEdgeCache && edgeCache guard",
	);
	assert.match(
		middlewareSource,
		/edgeCacheKey\s*=\s*new\s+Request\(\s*edgeCacheUrl,\s*\{\s*method:\s*"GET"/,
	);
});

test("middleware safely appends Link header without throwing on immutable responses", () => {
	assert.doesNotMatch(
		middlewareSource,
		/response\.headers\.append\(\s*"Link"/,
		"Direct response.headers.append throws on immutable Response.redirect() headers in Cloudflare Workers",
	);
	assert.match(
		middlewareSource,
		/response\s*=\s*appendResponseHeader\(\s*response,\s*"Link"/,
	);
});

test("appendResponseHeader handles immutable Response.redirect() 303 responses", () => {
	const redirect = Response.redirect(
		"https://cutover.senshac.com/es/contact?success=true",
		303,
	);
	assert.throws(() => {
		redirect.headers.append("Link", '</llms.txt>; rel="describedby"');
	}, TypeError);

	const updated = appendResponseHeader(
		redirect,
		"Link",
		'</llms.txt>; rel="describedby"',
	);
	assert.equal(updated.status, 303);
	assert.equal(
		updated.headers.get("Location"),
		"https://cutover.senshac.com/es/contact?success=true",
	);
	assert.equal(updated.headers.get("Link"), '</llms.txt>; rel="describedby"');
});

test("appendResponseHeader preserves mutable responses in place", async () => {
	const original = new Response("ok", {
		status: 200,
		headers: { "Content-Type": "text/plain" },
	});
	const updated = appendResponseHeader(
		original,
		"Link",
		'</llms.txt>; rel="describedby"',
	);
	assert.equal(updated, original);
	assert.equal(updated.headers.get("Link"), '</llms.txt>; rel="describedby"');
	assert.equal(await updated.text(), "ok");
});

test("appendResponseHeader handles null-body status responses with immutable headers", () => {
	const base = new Response(null, { status: 204 });
	Object.defineProperty(base, "headers", {
		value: new Proxy(base.headers, {
			get(target, prop) {
				if (prop === "append") {
					return () => {
						throw new TypeError("Can't modify immutable headers");
					};
				}
				const value = Reflect.get(target, prop, target);
				return typeof value === "function" ? value.bind(target) : value;
			},
		}),
	});

	const updated = appendResponseHeader(
		base,
		"Link",
		'</llms.txt>; rel="describedby"',
	);
	assert.equal(updated.status, 204);
	assert.equal(updated.headers.get("Link"), '</llms.txt>; rel="describedby"');
});

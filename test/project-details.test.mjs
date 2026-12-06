import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import test from "node:test";
import { transform } from "@astrojs/compiler";
import { pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { renderToString } from "astro/runtime/server/index.js";

const componentPath = resolve("src/components/sections/projects/Details.astro");
const calmaDetails = {
	title: "Calma",
	services: "HABITACIÓN FAMILIAR DE HOTEL / 50 m²",
	category: "Propuesta presentada con noordstudio_",
	servicesLabel: "",
	categoryLabel: "",
	areaLabel: "",
	locationLabel: "",
};

async function renderDetails(props) {
	const source = await readFile(componentPath, "utf8");
	const { code } = await transform(source, { filename: componentPath });
	const importableCode = code
		.replace(/interface Props \{[\s\S]*?\}\n/, "")
		.replaceAll("  createMetadata as $$createMetadata\n", "")
		.replace(/import \* as .*? from '..\/..\/R2Picture\.astro';\n/, "")
		.replace(/export const .*? = .*?;\n/, "")
		.replace('from "../../R2Picture.astro"', 'from "data:text/javascript,export default () => null"');
	const tempDirectory = await mkdtemp(join(resolve("."), ".project-details-test-"));
	try {
		const uniquePath = join(tempDirectory, "Details.mjs");
		await writeFile(uniquePath, importableCode);
		const { default: Component } = await import(pathToFileURL(uniquePath).href);
		const result = {
		createAstro: (props) => ({ props }),
		base: "/",
		userAssetsBase: "/",
		cancelled: false,
		clientDirectives: new Map(),
		inlinedScripts: new Set(),
		componentMetadata: {},
		compressHTML: false,
		cookies: {},
		links: [],
		params: {},
		partial: false,
		pathname: "/es/works/calma/",
		renderers: [],
		resolve: (path) => path,
		response: new Response(),
		request: new Request("http://localhost/es/works/calma/"),
		scripts: new Set(),
		styles: new Set(),
		_metadata: { propagators: new Set(), extraHead: [], extraStyleHashes: [], extraScriptHashes: [] },
		};
		return await renderToString(result, Component, props, {});
	} finally {
		await rm(tempDirectory, { recursive: true, force: true });
	}
}

test("project details omit legacy metadata and retain title and media", async () => {
	const html = await renderDetails({ ...calmaDetails });
	assert.equal(html, "");
	assert.doesNotMatch(html, /HABITACIÓN FAMILIAR DE HOTEL|Propuesta presentada con noordstudio_/);
	assert.doesNotMatch(html, /SERVICES|CATEGORY|AREA|LOCATION/);
	assert.doesNotMatch(html, /grid-cols-2 md:grid-cols-4/);
});

test("project details tolerate omitted values and labels", async () => {
	const source = await readFile(componentPath, "utf8");
	assert.match(source, /\{mediaId && <section/);
	const html = await renderDetails({ title: "Older project", category: "INTERIOR" });
	assert.doesNotMatch(html, /INTERIOR/);
	assert.doesNotMatch(html, /CATEGORY/);
	assert.doesNotMatch(html, /grid-cols-2 md:grid-cols-4/);
	assert.doesNotMatch(html, /undefined/);

	const labeledHtml = await renderDetails({
		title: "Labeled",
		category: "INTERIOR",
		categoryLabel: "CATEGORY",
	});
	assert.doesNotMatch(labeledHtml, /CATEGORY|INTERIOR/);
	assert.doesNotMatch(labeledHtml, /grid-cols-2 md:grid-cols-4/);

	const emptyHtml = await renderDetails({ title: "Empty project" });
	assert.equal(emptyHtml, "");
});

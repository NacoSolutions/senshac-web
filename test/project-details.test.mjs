import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { transform } from "@astrojs/compiler";
import { pathToFileURL } from "node:url";
import { renderToString } from "astro/runtime/server/index.js";
import { resolve } from "node:path";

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

let renderId = 0;

async function renderDetails(props) {
	const source = await readFile(componentPath, "utf8");
	const { code } = await transform(source, { filename: componentPath });
	const importableCode = code
		.replace(/interface Props \{[\s\S]*?\}\n/, "")
		.replaceAll("  createMetadata as $$createMetadata\n", "")
		.replace(/import \* as .*? from '..\/..\/R2Picture\.astro';\n/, "")
		.replace(/export const .*? = .*?;\n/, "")
		.replace('from "../../R2Picture.astro"', 'from "data:text/javascript,export default () => null"');
	const uniquePath = resolve(`.astro/project-details-${process.pid}-${renderId++}.mjs`);
	await import("node:fs/promises").then(({ writeFile }) => writeFile(uniquePath, importableCode));
	const uniqueUrl = pathToFileURL(uniquePath).href;
	const { default: Component } = await import(uniqueUrl);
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
	return renderToString(result, Component, props, {});
}

test("Calma renders canonical unlabelled values without the legacy grid", async () => {
	const html = await renderDetails(calmaDetails);
	assert.match(html, /HABITACIÓN FAMILIAR DE HOTEL \/ 50 m²/);
	assert.match(html, /Propuesta presentada con noordstudio_/);
	assert.doesNotMatch(html, /SERVICES|CATEGORY|AREA|LOCATION/);
	assert.doesNotMatch(html, /grid-cols-2 md:grid-cols-4/);
});

test("project details tolerate omitted values and labels", async () => {
	const html = await renderDetails({ title: "Older project", category: "INTERIOR" });
	assert.match(html, /INTERIOR/);
	assert.doesNotMatch(html, /CATEGORY/);
	assert.doesNotMatch(html, /grid-cols-2 md:grid-cols-4/);
	assert.doesNotMatch(html, /undefined/);

	const labeledHtml = await renderDetails({
		title: "Labeled",
		category: "INTERIOR",
		categoryLabel: "CATEGORY",
	});
	assert.match(labeledHtml, /CATEGORY/);
	assert.match(labeledHtml, /grid-cols-2 md:grid-cols-4/);

	const emptyHtml = await renderDetails({ title: "Empty project" });
	assert.doesNotMatch(emptyHtml, /Project details|grid-cols-2 md:grid-cols-4/);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const studio = await readFile(new URL("../src/pages/[lang]/studio.astro", import.meta.url), "utf8");
const mission = await readFile(new URL("../src/components/sections/editorial/Mission.astro", import.meta.url), "utf8");

test("studio pairs mission and trajectory media by block structure across localized headings", () => {
	const media = (mediaId) => ({ _template: "media", mediaId });
	const fixtures = {
		es: [
			{ _template: "statement", label: "Ester" },
			media("monochrome-shop-interior-sketch"),
			{ _template: "text", title: "TRAYECTORIA" },
			media("crushed-rock"),
			{ _template: "list", title: "RECONOCIMIENTOS" },
			{ _template: "text", title: "¿POR QUÉ TRABAJAR CON SENS*HAC?" },
			{ _template: "showcase", mediaId: "la-trobada" },
			{ _template: "text", title: "¿Tienes un proyecto entre manos?" },
			{ _template: "callout" },
		],
		ca: [
			{ _template: "statement", label: "Ester" },
			media("monochrome-shop-interior-sketch"),
			{ _template: "text", title: "TRAJECTÒRIA" },
			media("crushed-rock"),
			{ _template: "list", title: "RECONEIXEMENTS" },
			{ _template: "text", title: "PER QUÈ TREBALLAR AMB SENS*HAC?" },
			{ _template: "showcase", mediaId: "la-trobada" },
			{ _template: "text", title: "Tens un negoci entre mans?" },
			{ _template: "callout" },
		],
		en: [
			{ _template: "statement", label: "Ester" },
			media("monochrome-shop-interior-sketch"),
			{ _template: "text", title: "MY BACKGROUND" },
			media("crushed-rock"),
			{ _template: "list", title: "RECOGNITIONS" },
			{ _template: "text", title: "WHY WORK WITH SENS*HAC?" },
			{ _template: "showcase", mediaId: "la-trobada" },
			{ _template: "text", title: "Have a business idea in mind?" },
			{ _template: "callout" },
		],
	};
	const pair = (blocks, block) => {
		const sketch = blocks.find((item) => item._template === "media" && item.mediaId.includes("monochrome-shop-interior-sketch"));
		const rock = blocks.find((item) => item._template === "media" && item.mediaId.includes("crushed-rock"));
		const adjacentText = rock && blocks[blocks.indexOf(rock) - 1];
		if (block._template === "statement") return sketch;
		if (block === adjacentText) return rock;
	};

	for (const [locale, blocks] of Object.entries(fixtures)) {
		assert.equal(blocks.length, 9, `${locale} fixture follows the full studio block order`);
		assert.equal(pair(blocks, blocks[0]).mediaId, "monochrome-shop-interior-sketch");
		assert.equal(pair(blocks, blocks[2]).mediaId, "crushed-rock");
		assert.equal(pair(blocks, blocks[7]), undefined, `${locale} CTA text does not receive trajectory media`);
	}
	assert.match(studio, /block\._template === "statement" \? missionSketch/);
	assert.match(studio, /const trajectoryBlock = trajectoryMedia && studioBlocks\[studioBlocks\.indexOf\(trajectoryMedia\) - 1\]/);
	assert.match(studio, /block === trajectoryBlock \? trajectoryMedia/);
	assert.match(studio, /if \(isPairedStudioMedia\(block\)\) return null/);

test("studio roles derive structurally across localized headings", () => {
	for (const blocks of Object.values({
		es: [{ _template: "text" }, { _template: "list" }, { _template: "text" }, { _template: "callout" }, { _template: "text" }],
		ca: [{ _template: "text" }, { _template: "list" }, { _template: "text" }, { _template: "callout" }, { _template: "text" }],
		en: [{ _template: "text" }, { _template: "list" }, { _template: "text" }, { _template: "callout" }, { _template: "text" }],
	})) {
		const list = blocks.find((block) => block._template === "list");
		const proposition = list && blocks[blocks.indexOf(list) + 1];
		const callout = blocks.findIndex((block) => block._template === "callout");
		const project = callout > 0 ? blocks[callout - 1] : undefined;
		assert.equal(project, blocks[2]);
		assert.equal(proposition, blocks[2]);
	}
	assert.match(studio, /const propositionBlock = listBlock && studioBlocks\[studioBlocks\.indexOf\(listBlock\) \+ 1\]/);
	assert.match(studio, /const projectCtaBlock = calloutIdx > 0 \? studioBlocks\[calloutIdx - 1\] : undefined/);
	assert.match(studio, /studioRole=\{/);
});
	assert.match(mission, /item\.type === "h2"/);
	assert.doesNotMatch(mission, /MISIÓN/);
	assert.match(mission, /<R2Picture id=\{companionMedia\.mediaId/);
});

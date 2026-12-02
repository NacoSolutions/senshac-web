import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const studio = await readFile(new URL("../src/pages/[lang]/studio.astro", import.meta.url), "utf8");
const mission = await readFile(new URL("../src/components/sections/editorial/Mission.astro", import.meta.url), "utf8");

test("studio pairs mission and trajectory media by block structure across localized headings", () => {
	const media = { _template: "media", mediaId: "monochrome-shop-interior-sketch" };
	const missionBlock = { _template: "statement", label: "Our story" };
	const blocks = [missionBlock, { _template: "showcase" }, { _template: "text", title: "La trajectòria" }];
	const pair = (block, index) => block._template === "statement" ? media : block._template === "text" && index > blocks.findIndex((item) => item._template === "showcase") && block.title ? { _template: "media", mediaId: "crushed-rock" } : undefined;

	for (const localizedMission of [missionBlock, { ...missionBlock, label: "La nostra història" }, { ...missionBlock, label: "Our story" }]) {
		assert.equal(pair(localizedMission), media);
	}
	assert.match(studio, /block\._template === "statement" \? missionSketch/);
	assert.match(studio, /block\._template === "text" && index > studioBlocks\.findIndex\(\(item\) => item\._template === "showcase"\) && block\.title \? trajectoryMedia/);
	assert.match(studio, /if \(isPairedStudioMedia\(block\)\) return null/);
	assert.match(mission, /item\.type === "h2"/);
	assert.doesNotMatch(mission, /MISIÓN/);
	assert.match(mission, /<R2Picture id=\{companionMedia\.mediaId/);
	assert.equal(pair(blocks[2], 2).mediaId, "crushed-rock");
	assert.equal(pair({ _template: "text", title: "TRAYECTORIA" }, 2).mediaId, "crushed-rock");
});

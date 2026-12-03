import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const page = await readFile(new URL("../src/pages/[lang]/works/[slug].astro", import.meta.url), "utf8");
const details = await readFile(new URL("../src/components/sections/projects/Details.astro", import.meta.url), "utf8");

test("project pages remove legacy metadata and retain case study content renderer", () => {
  assert.doesNotMatch(details, /detailValues|hasLabels|Project details/);
  assert.match(details, /<h1/);
  assert.match(details, /mediaId &&/);
  assert.match(page, /BlocksRenderer/);
});

test("project navigation follows deterministic localized publish date order", () => {
  assert.match(page, /getCollection\("projects"/);
  assert.match(page, /startsWith\(`\$\{lang\}\/`\) && !data\.draft/);
  assert.match(page, /b\.data\.publishDate\?\.getTime\(\).*a\.data\.publishDate/);
  assert.match(page, /a\.data\.slug\.localeCompare\(b\.data\.slug\)/);
  assert.match(page, /href=\{`\/\$\{lang\}\/works\/\$\{previousProject\.data\.slug\}`\}/);
  assert.match(page, /href=\{`\/\$\{lang\}\/works\/\$\{nextProject\.data\.slug\}`\}/);
});

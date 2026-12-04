import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
const showcase = await readFile(new URL("../src/components/sections/editorial/Showcase.astro", import.meta.url), "utf8");
const home = await readFile(new URL("../src/pages/[lang]/index.astro", import.meta.url), "utf8");
test("carousel header follows the owner title-only overlay override", () => {
  const header = showcase.match(/\.showcase-project-carousel__overlay\s*\{([^}]+)\}/s)?.[1];
  assert.ok(showcase.includes(".showcase-project-carousel__slide::before"));
  assert.ok(header?.includes("opacity: 0"));
  assert.ok(header?.includes("inset: 0"));
  assert.match(showcase, /<h3>\{slide\.title\}<\/h3>/);
  assert.doesNotMatch(showcase, /showcase-project-carousel__description">\{slide\.description\}/);
  assert.ok(!showcase.includes(".showcase-project-carousel__overlay::after"));
});
test("RUDE two-image feature fills its split and overlays the right-side label", () => {
  assert.ok(home.includes("rude-feature"));
  assert.match(home, /\.rude-feature > :first-child \{ grid-column: 1 \/ 3; \}/);
  assert.ok(showcase.includes("rude-feature__media"));
  assert.ok(showcase.includes("rude-feature__overlay"));
});

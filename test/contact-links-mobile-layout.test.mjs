import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('contact links render in a two-column mobile grid before the form, without changing desktop layout', async () => {
  const source = await readFile(new URL('../src/components/sections/contact/ContactBlock.astro', import.meta.url), 'utf8');
  assert.match(source, /class="contact-block__links editorial-rail-left text-white"/);
  assert.match(source, /class="contact-block__form editorial-rail-main"/);
  assert.match(source, /@media \(max-width: 767px\)[\s\S]*?grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.ok(source.indexOf('contact-block__links editorial-rail-left') < source.indexOf('contact-block__form editorial-rail-main'));
  assert.match(source, /@media \(max-width: 767px\)[\s\S]*?\.contact-block__grid \{[\s\S]*?display: flex;[\s\S]*?flex-direction: column;/);
  assert.match(source, /editorial-grid-12 items-start/);
});

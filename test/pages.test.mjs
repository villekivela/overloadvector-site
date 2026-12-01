import assert from "node:assert/strict";
import { test } from "node:test";
import { page } from "./dist.mjs";
import { PAGES } from "./pages.mjs";

for (const [route, heading] of Object.entries(PAGES)) {
  test(`${route} is the ${heading} page`, () => {
    assert.match(page(route), new RegExp(`<h1[^>]*>\\s*${heading}\\s*</h1>`));
  });
}

// Connecting Claude or Android's backup copies training off the phone, as the answer goes on to say.
test("the FAQ's privacy answer opens by saying where training is kept, not that it never leaves", () => {
  const html = page("/faq/");
  const [, paragraph] = html.slice(html.indexOf('id="is-my-data-private"')).match(/<p\b[^>]*>([\s\S]*?)<\/p>/);
  const answer = paragraph.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  assert.match(answer, /^Your training is kept on your phone\. /);
  assert.match(answer, /Your training goes elsewhere only if you choose: to Anthropic .* to your Overload Vector account .* to your Google account/);
});

test("getting started says where training is kept, not that it never leaves", () => {
  const words = page("/docs/getting-started/").replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
  assert.match(words, /Your training is kept on your phone, and you need an account only to connect Claude\./);
  assert.doesNotMatch(words, /Your training stays on your phone/);
});

import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeNewsHtml } from "./sanitizeNewsHtml.mjs";

test("keeps ordinary formatted legacy article HTML", () => {
  const result = sanitizeNewsHtml(
    '<h2 class="article-title">Update</h2><p>Read <a href="https://example.com/news">more</a>.</p><ul><li>One</li></ul><table><tbody><tr><td colspan="2">Value</td></tr></tbody></table><img src="/storage/news/photo.jpg" alt="Photo" width="640">'
  );

  assert.match(result, /<h2 class="article-title">Update<\/h2>/);
  assert.match(result, /href="https:\/\/example\.com\/news"/);
  assert.match(result, /<ul><li>One<\/li><\/ul>/);
  assert.match(result, /colspan="2"/);
  assert.match(result, /src="\/storage\/news\/photo\.jpg"/);
});

test("removes executable markup, event handlers, styles and unsafe URLs", () => {
  const result = sanitizeNewsHtml(
    '<p onclick="alert(1)" style="background:url(javascript:alert(1))">Safe</p><script>alert(1)</script><iframe src="https://evil.test"></iframe><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">bad</a><a href="data:text/html,evil">data</a><svg><a xlink:href="javascript:alert(1)">svg</a></svg>'
  );

  assert.match(result, /<p>Safe<\/p>/);
  assert.doesNotMatch(result, /script|iframe|onclick|onerror|style=|javascript:|data:text|svg|xlink/i);
});

test("does not allow protocol-relative URLs or active form content", () => {
  const result = sanitizeNewsHtml(
    '<a href="//evil.test/path">external</a><form action="https://evil.test"><input name="x"></form><a href="/ru/legal">legal</a>'
  );

  assert.doesNotMatch(result, /href="\/\/evil\.test|<form|<input/i);
  assert.match(result, /href="\/ru\/legal"/);
});

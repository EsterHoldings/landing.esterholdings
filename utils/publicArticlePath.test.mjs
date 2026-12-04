import assert from "node:assert/strict";
import { test } from "node:test";
import { publicPathFromCanonical } from "./publicArticlePath.mjs";

test("keeps valid site paths and converts canonical HTTP links into site paths", () => {
  const path = "/en/news/release-notes?from=home#changes";
  assert.equal(publicPathFromCanonical(path), path);
  assert.equal(publicPathFromCanonical(`https://esterholdings.space${path}`), path);
});

test("declines URLs that cannot safely become site-local article links", () => {
  for (const value of [
    42,
    null,
    "//external.example/news/release-notes",
    "https://esterholdings.space//external.example/news/release-notes",
    "mailto:news@example.com",
    "relative/article",
    "/en/news/example\\path",
    "/en/news/example\npath",
  ]) {
    assert.equal(publicPathFromCanonical(value), null);
  }
});

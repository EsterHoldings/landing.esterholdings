import assert from "node:assert/strict";
import { test } from "node:test";
import { legacyThemeScript } from "./legacyThemeScript.mjs";

test("reject retired Ester scripts and source maps on normalized paths", () => {
  for (const path of [
    "/wp-content/themes/ester/build/js/common.js",
    "/wp-content/themes/ester/build/js/common.js.map",
    "/en/wp-content/themes/ester/build/js/COMMON.JS.MAP",
  ]) {
    assert.equal(legacyThemeScript(path), true);
  }
});

test("leave media, current bundles and unrelated paths alone", () => {
  for (const path of [
    "/wp-content/uploads/pref_4742-730x440.jpg",
    "/_nuxt/common.js",
    "/en/",
    "/wp-content/themes/ester/build/js/common.js.jpg",
  ]) {
    assert.equal(legacyThemeScript(path), false);
  }
});

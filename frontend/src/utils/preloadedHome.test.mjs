import test from "node:test";
import assert from "node:assert/strict";
import { getPreloadedHome, preloadHome } from "./preloadedHome.js";

test("nothing is preloaded by default, so prerendering uses the lazy route", () => {
  assert.equal(getPreloadedHome(), null);
});

test("the component is available once the code has loaded", async () => {
  const Home = () => null;
  await preloadHome(async () => ({ default: Home }));
  assert.equal(getPreloadedHome(), Home);
});

test("a failed load does not reject and falls back to the lazy route", async () => {
  await preloadHome(() => Promise.reject(new Error("chunk missing")));
  assert.equal(getPreloadedHome(), null);
});

test("an import that resolves to nothing (chunk error already handled) falls back too", async () => {
  await preloadHome(async () => undefined);
  assert.equal(getPreloadedHome(), null);
});

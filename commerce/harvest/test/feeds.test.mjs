/** The elements of a Feed file: an entry without `@id` is no element, a repeated `@id` is dropped and the first stands ("Element" in feed.md). */
import test from "node:test";
import assert from "node:assert/strict";
import { partitionElements } from "../dist/index.js";

test("an entry without @id and a repeated @id get no row and are counted", () => {
  const a = { "@type": "Product", "@id": "https://merchant.example/p/a#product", name: "A" };
  const b = { "@type": "Product", "@id": "https://merchant.example/p/b#product", name: "B" };
  const { kept, dropped } = partitionElements([a, { "@type": "Product", name: "no id" }, { ...a, name: "A again" }, b, { "@id": 5 }]);
  assert.deepEqual(kept, [a, b], "the first entry of a repeated @id stands");
  assert.deepEqual(dropped, { no_id: 2, duplicate_id: 1 });
});

test("a value that is no array has no elements", () => {
  assert.deepEqual(partitionElements(undefined), { kept: [], dropped: {} });
  assert.deepEqual(partitionElements("x"), { kept: [], dropped: {} });
});

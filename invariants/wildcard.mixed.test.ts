import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isAllExact,
  isAllWildcard,
  isMixedRecipe,
  slotMix,
} from "./wildcard.ts";

describe("isMixedRecipe", () => {
  it("is true when exact and wildcard both appear", () => {
    const slots = [
      { templateId: 1, schema: "items" },
      { templateId: -1, schema: "items" },
    ];
    assert.deepEqual(slotMix(slots), { exact: 1, wildcard: 1 });
    assert.equal(isMixedRecipe(slots), true);
    assert.equal(isAllExact(slots), false);
    assert.equal(isAllWildcard(slots), false);
  });
});

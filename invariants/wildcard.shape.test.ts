import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isAllExact,
  isAllWildcard,
  slotMix,
  type RequireSlot,
} from "./wildcard.ts";

describe("recipe shape", () => {
  it("classifies exact-only and wildcard-only recipes", () => {
    const exact: RequireSlot[] = [
      { templateId: 1, schema: "pixals" },
      { templateId: 2, schema: "pixals" },
    ];
    assert.deepEqual(slotMix(exact), { exact: 2, wildcard: 0 });
    assert.equal(isAllExact(exact), true);
    assert.equal(isAllWildcard(exact), false);

    const wild: RequireSlot[] = [
      { templateId: -1, schema: "pixals" },
      { templateId: -1, schema: "items" },
    ];
    assert.deepEqual(slotMix(wild), { exact: 0, wildcard: 2 });
    assert.equal(isAllWildcard(wild), true);
    assert.equal(isAllExact(wild), false);
  });
});

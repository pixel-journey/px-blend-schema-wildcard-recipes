import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { slotMix } from "./wildcard.ts";

describe("slotMix", () => {
  it("counts one exact slot and one schema wildcard", () => {
    assert.deepEqual(
      slotMix([
        { templateId: -1, schema: "pixsch" },
        { templateId: 50, schema: "pixsch" },
      ]),
      { exact: 1, wildcard: 1 },
    );
  });
});

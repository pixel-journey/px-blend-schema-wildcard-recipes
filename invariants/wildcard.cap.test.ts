import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { matchSlots, type AssetOffer, type RequireSlot } from "./wildcard.ts";

const alice = "alice";

describe("twenty slots match and minus two is not a wildcard", () => {
  it("accepts a recipe of 20 and refuses template id -2", () => {
    const slots: RequireSlot[] = Array.from({ length: 20 }, (_, i) => ({
      templateId: i + 1,
      schema: "pixsch",
    }));
    const offers: AssetOffer[] = slots.map((slot, i) => ({
      assetId: BigInt(i + 1),
      templateId: slot.templateId,
      schema: "pixsch",
      owner: alice,
    }));
    const ids = matchSlots(slots, offers, alice);
    assert.equal(ids.length, 20);
    assert.equal(ids[19], 20n);

    assert.throws(
      () =>
        matchSlots(
          [{ templateId: -2, schema: "pixsch" }],
          [{ assetId: 1n, templateId: 9, schema: "pixsch", owner: alice }],
          alice,
        ),
      /bad template id/,
    );
  });
});

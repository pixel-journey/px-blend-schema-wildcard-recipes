import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  planCraftHandoff,
  wildcardIsNotMintTemplate,
} from "./craftHandoff.ts";

describe("craftHandoff", () => {
  it("projects matched offers into craft ingredients in slot order", () => {
    const slots = [
      { templateId: 1001, schema: "cards" },
      { templateId: -1, schema: "cards" },
    ];
    const offers = [
      {
        assetId: 20n,
        templateId: 2002,
        schema: "cards",
        owner: "alice",
      },
      {
        assetId: 10n,
        templateId: 1001,
        schema: "cards",
        owner: "alice",
      },
    ];
    const hand = planCraftHandoff(slots, offers, "alice");
    assert.equal(hand.ok, true);
    if (hand.ok) {
      assert.deepEqual(hand.orderedAssetIds, [10n, 20n]);
      assert.equal(hand.ingredients[0].templateId, 1001);
      assert.equal(hand.ingredients[1].templateId, 2002);
      assert.equal(hand.ingredients.every((i) => i.templateId !== -1), true);
    }
    assert.equal(wildcardIsNotMintTemplate(), true);
  });
});

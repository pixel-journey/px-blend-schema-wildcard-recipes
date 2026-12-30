import { describe, expect, it } from "vitest";
import {
  planCraftHandoff,
  wildcardIsNotMintTemplate,
} from "./craftHandoff";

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
    expect(hand.ok).toBe(true);
    if (hand.ok) {
      expect(hand.orderedAssetIds).toEqual([10n, 20n]);
      expect(hand.ingredients[0].templateId).toBe(1001);
      expect(hand.ingredients[1].templateId).toBe(2002);
      expect(hand.ingredients.every((i) => i.templateId !== -1)).toBe(true);
    }
    expect(wildcardIsNotMintTemplate()).toBe(true);
  });
});

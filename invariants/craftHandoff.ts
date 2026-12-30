/**
 * Educational handoff from wildcard matching to the simple NFT craft lab.
 * Does not mint, burn, or broadcast.
 *
 * Host flow:
 * 1. matchSlots(slots, offers, caller) → ordered asset ids
 * 2. toCraftIngredients(...) → Ingredient[] for px-blend-simple-nft-to-nft
 * 3. craft(...) in the sibling lab builds unsent burn/treasury + mint actions
 */

import {
  matchSlots,
  type AssetOffer,
  type RequireSlot,
} from "./wildcard.ts";

/** Shape expected by px-blend-simple-nft-to-nft Ingredient. */
export type CraftIngredient = {
  assetId: bigint;
  templateId: number;
  owner: string;
};

export type HandoffOk = {
  ok: true;
  orderedAssetIds: bigint[];
  ingredients: CraftIngredient[];
  /** Reminder: wildcards resolved offline; chain still owns truth. */
  notes: string[];
};

/**
 * Match slots then project offers into craft ingredients in slot order.
 * Template ids on ingredients come from the matched offer, not from -1.
 */
export function planCraftHandoff(
  slots: readonly RequireSlot[],
  offers: readonly AssetOffer[],
  caller: string
):
  | { ok: false; reason: string }
  | HandoffOk {
  try {
    const orderedAssetIds = matchSlots(slots, offers, caller);
    const byId = new Map(offers.map((o) => [o.assetId.toString(), o]));
    const ingredients: CraftIngredient[] = orderedAssetIds.map((id) => {
      const o = byId.get(id.toString());
      if (!o) throw new Error("internal: matched id missing from offers");
      return {
        assetId: o.assetId,
        templateId: o.templateId,
        owner: o.owner,
      };
    });
    return {
      ok: true,
      orderedAssetIds,
      ingredients,
      notes: [
        "Exact slots bound before schema wildcards.",
        "Ingredient templateId is always the live asset template (≥ 1), never -1.",
        "Pass ingredients to px-blend-simple-nft-to-nft craft() for unsent actions.",
        "This lab does not check burnable, minter auth, or output supply.",
      ],
    };
  } catch (e) {
    return {
      ok: false,
      reason: e instanceof Error ? e.message : "match failed",
    };
  }
}

/** Wildcard -1 is a matcher token only; never a mint template id. */
export function wildcardIsNotMintTemplate(): true {
  return true;
}

# Match → craft handoff

> **Trust:** `educational-reference`. `invariants/craftHandoff.ts` does not broadcast.

| Step | Lab |
| --- | --- |
| 1. Exact-then-wildcard assignment | `matchSlots` in this repo |
| 2. Ingredient projection | `planCraftHandoff` |
| 3. Unsent burn/treasury + mint | [px-blend-simple-nft-to-nft](https://github.com/pixel-journey/px-blend-simple-nft-to-nft) `craft()` |

```ts
const hand = planCraftHandoff(slots, offers, "alice");
if (hand.ok) {
  // hand.ingredients → craft(recipe, hand.ingredients, ...)
}
```

**Rules**

- `template_id: -1` is a **matcher** token only.
- Ingredient `templateId` after handoff is always the live asset template (≥ 1).
- This lab does not assert burnable, minter auth, or output supply — the craft lab does.

## What this page will not claim

- On-chain blend contract deployment.
- That matching alone is permission to mint.
- A broadcast from this repository.

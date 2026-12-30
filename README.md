# Schema wildcard recipe matching (`template_id: -1`)

Educational **two-pass** matcher: exact slots first, then schema wildcards. Returns asset ids in slot order. No mint/burn — hand results to the simple blend lab for disposition.

| Doc | Role |
| --- | --- |
| [EDUCATION.md](EDUCATION.md) | Why exact-before-wildcard |
| [WORKED-EXAMPLES.md](WORKED-EXAMPLES.md) | Slot-order tables |
| [TIPS.md](TIPS.md) | UX and porting |
| [SECURITY.md](SECURITY.md) | Greedy matcher attack |
| [SOURCES.md](SOURCES.md) | AtomicAssets + siblings |

```bash
npm test
```

MIT — Pixel Journey


## C++ Smart Contract (`contracts/src/px_wildcard_blend.cpp`)

This repository now includes a compiling Antelope / WAX C++17 contract (`px_wildcard_blend`) built deterministically in CI via `waxteam/cdt:v5.0.3wax02-v4.1.0`.

- **Status**: Educational example — not deployed on WAX mainnet and not audited.
- **Two-pass algorithm**: Pass 1 binds all exact `template_id > 0` slots first; Pass 2 binds remaining assets to `template_id == -1` schema wildcards. This prevents a wildcard slot from greedily consuming the only asset that satisfies an exact slot. Also exposes a `[[eosio::read_only]]` `previewmatch` query!

### Read More

- [WAX AtomicAssets Tutorial](https://docs.wax.io/build/tutorials/howto_atomicassets)
- [AtomicAssets Contract Reference](https://github.com/pinknetworkx/atomicassets-contract)

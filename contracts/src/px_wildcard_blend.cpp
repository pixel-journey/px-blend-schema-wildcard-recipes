#include <eosio/asset.hpp>
#include <eosio/eosio.hpp>
#include <string>
#include <vector>

using namespace eosio;

/**
 * Educational AtomicAssets two-pass schema wildcard recipe matcher (template_id == -1).
 *
 * Teaches:
 * - Two-pass slot matching: Pass 1 binds exact template_id slots FIRST so wildcards never steal
 *   an exact asset needed by another slot; Pass 2 binds remaining assets to schema-scoped (-1) wildcards
 * - Reading live AtomicAssets rows from atomicassets::assets scoped to the owner
 * - Strict get_first_receiver() verification on atomicassets::transfer
 *
 * Educational example — not deployed on mainnet and not audited.
 */
CONTRACT px_wildcard_blend : public contract {
public:
    using contract::contract;

    struct aa_asset_row {
        uint64_t asset_id;
        name collection_name;
        name schema_name;
        int32_t template_id;
        name ram_payer;
        std::vector<asset> backed_tokens;
        std::vector<uint8_t> immutable_serialized_data;
        std::vector<uint8_t> mutable_serialized_data;

        uint64_t primary_key() const { return asset_id; }
    };
    using aa_assets_table = multi_index<"assets"_n, aa_asset_row>;

    struct recipe_slot {
        name schema_name;
        int32_t template_id = -1; // -1 means any template in schema_name (wildcard)
    };

    struct [[eosio::table]] wildcard_recipe {
        uint64_t recipe_id = 0;
        name collection_name;
        std::vector<recipe_slot> slots;
        bool active = true;

        uint64_t primary_key() const { return recipe_id; }
    };

    struct [[eosio::table]] match_record {
        uint64_t id = 0;
        name crafter;
        uint64_t recipe_id = 0;
        std::vector<uint64_t> matched_asset_ids; // ordered by recipe slot index

        uint64_t primary_key() const { return id; }
    };

    using recipes_table = multi_index<"wrecipes"_n, wildcard_recipe>;
    using matches_table = multi_index<"matches"_n, match_record>;

    [[eosio::action]]
    void setrecipe(uint64_t recipe_id, const name& collection_name, const std::vector<recipe_slot>& slots, bool active) {
        require_auth(get_self());
        check(!slots.empty() && slots.size() <= 10, "slots must be 1..10");
        for (const auto& s : slots) {
            check(s.schema_name.value != 0, "schema_name required");
            check(s.template_id == -1 || s.template_id > 0, "template_id must be -1 (wildcard) or > 0");
        }

        recipes_table recs(get_self(), get_self().value);
        auto it = recs.find(recipe_id);
        if (it == recs.end()) {
            recs.emplace(get_self(), [&](auto& r) {
                r.recipe_id = recipe_id;
                r.collection_name = collection_name;
                r.slots = slots;
                r.active = active;
            });
        } else {
            recs.modify(it, same_payer, [&](auto& r) {
                r.collection_name = collection_name;
                r.slots = slots;
                r.active = active;
            });
        }
    }

    // Read-only two-pass verification of a user's supplied asset_ids against a wildcard recipe.
    [[eosio::action, eosio::read_only]]
    std::vector<uint64_t> previewmatch(uint64_t recipe_id, const name& owner, const std::vector<uint64_t>& asset_ids) {
        return match_two_pass(recipe_id, owner, asset_ids);
    }

    [[eosio::on_notify("atomicassets::transfer")]]
    void on_nft_transfer(const name& from, const name& to, const std::vector<uint64_t>& asset_ids, const std::string& memo) {
        if (from == get_self() || to != get_self()) return;
        check(get_first_receiver() == "atomicassets"_n, "invalid nft notification source");

        const std::string prefix = "wblend:";
        check(memo.size() > prefix.size() && memo.compare(0, prefix.size(), prefix) == 0, "memo must be 'wblend:<recipe_id>'");
        const uint64_t recipe_id = parse_uint64(memo.substr(prefix.size()));

        const auto ordered = match_two_pass(recipe_id, get_self(), asset_ids);

        matches_table mt(get_self(), get_self().value);
        mt.emplace(get_self(), [&](auto& m) {
            m.id = mt.available_primary_key();
            m.crafter = from;
            m.recipe_id = recipe_id;
            m.matched_asset_ids = ordered;
        });
    }

    [[eosio::action]]
    void clearmatch(uint64_t id) {
        require_auth(get_self());
        matches_table mt(get_self(), get_self().value);
        auto it = mt.find(id);
        check(it != mt.end(), "match not found");
        mt.erase(it);
    }

private:
    std::vector<uint64_t> match_two_pass(uint64_t recipe_id, const name& scope_owner, const std::vector<uint64_t>& asset_ids) const {
        recipes_table recs(get_self(), get_self().value);
        auto rit = recs.find(recipe_id);
        check(rit != recs.end() && rit->active, "recipe not found or inactive");
        check(asset_ids.size() == rit->slots.size(), "asset count must equal recipe slot count");

        aa_assets_table aa("atomicassets"_n, scope_owner.value);
        struct loaded_asset {
            uint64_t id;
            name schema;
            int32_t template_id;
            bool used;
        };
        std::vector<loaded_asset> pool;
        pool.reserve(asset_ids.size());

        for (size_t i = 0; i < asset_ids.size(); ++i) {
            for (size_t j = 0; j < i; ++j) {
                check(asset_ids[j] != asset_ids[i], "duplicate asset_id");
            }
            auto ait = aa.find(asset_ids[i]);
            check(ait != aa.end(), "asset not found in scope");
            check(ait->collection_name == rit->collection_name, "wrong collection");
            pool.push_back(loaded_asset{ait->asset_id, ait->schema_name, ait->template_id, false});
        }

        std::vector<uint64_t> result(rit->slots.size(), 0ULL);

        // Pass 1: exact template_id slots first.
        for (size_t s = 0; s < rit->slots.size(); ++s) {
            if (rit->slots[s].template_id == -1) continue;
            bool matched = false;
            for (auto& a : pool) {
                if (!a.used && a.schema == rit->slots[s].schema_name && a.template_id == rit->slots[s].template_id) {
                    a.used = true;
                    result[s] = a.id;
                    matched = true;
                    break;
                }
            }
            check(matched, "missing required exact template asset");
        }

        // Pass 2: schema-scoped wildcard slots (template_id == -1).
        for (size_t s = 0; s < rit->slots.size(); ++s) {
            if (rit->slots[s].template_id != -1) continue;
            bool matched = false;
            for (auto& a : pool) {
                if (!a.used && a.schema == rit->slots[s].schema_name) {
                    a.used = true;
                    result[s] = a.id;
                    matched = true;
                    break;
                }
            }
            check(matched, "missing required schema wildcard asset");
        }

        return result;
    }

    static uint64_t parse_uint64(const std::string& s) {
        check(!s.empty() && s.size() <= 20, "invalid recipe_id");
        uint64_t val = 0;
        for (char c : s) {
            check(c >= '0' && c <= '9', "recipe_id must be digits");
            val = val * 10ULL + static_cast<uint64_t>(c - '0');
        }
        return val;
    }
};

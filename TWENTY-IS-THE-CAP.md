# Twenty slots match. Minus two is not a wildcard.

`MAX_SLOTS` is `20`. A recipe of `20` distinct assets returns `20` ids, and the last id is `20`. A recipe of `21` is refused. The cap is inclusive.

Template id `-1` means any template in the named schema. Template id `-2` does not. It is a bad id, the same class of refusal as `0`. There is one wildcard value, not a range of negative numbers.

This file does not mint or burn.

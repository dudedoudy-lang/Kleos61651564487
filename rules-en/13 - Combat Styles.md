# 13 — Combat Styles

---

> **Previous version:** style freely defined by the player ("Sword fighting", "Bow", etc.), 1 single style at creation.
> **Current version:** 6 **generic** styles by weapon type, replacing the logic by specific weapon.

Combat Styles form **Level 2** of the skill architecture (see [[10 - Skills — General Architecture]]), alongside Magic.

## 6 Available Styles

| | Melee | Ranged |
|---|---|---|
| **Slashing** | Sword | Discus |
| **Piercing** | Spear | Bow |
| **Blunt** | Club | Sling |

A player wielding two weapons of the same family (e.g. sword and axe, both Slashing melee) uses the **same Style** without distinction.

## Bonuses and Penalties by Weapon

> System validated orally, set down in writing here for the first time. Each representative weapon of a Style has its own bonus and penalty, independent of the [[08 - Damage, Weapons and Armor|damage formula]] and the standard attack roll (see [[07 - Combat — Structure and Actions]]).

| Style | Bonus | Penalty |
|---|---|---|
| **Spear** (Piercing melee) | **Ignores half of the target's armor Absorption** (rounded down — see [[08 - Damage, Weapons and Armor]]). **No longer** has a reach bonus: the +2m is replaced, not stacked | +1 required success in enclosed/narrow spaces ("required successes" lever, see [[02 - Resolution System — The Blood]]) |
| **Club** (Blunt melee) | Damage dealt to the armor's **Durability** is **×2** (detail in [[08 - Damage, Weapons and Armor]]) | Using the "Dash" action (see [[07 - Combat — Structure and Actions]]) costs **both actions of the round** (main + extra) if a Club is equipped |
| **Sword** (Slashing melee) | **Opening**: a Sword attack opens the target's guard, whether it hits or not; the next attack against that target, by anyone, is **critical** if it hits (weapon dice at maximum) — see [[07 - Combat — Structure and Actions#Opening (Sword)\|Opening]] | **Dulling**: at the end of each combat in which it was used, coin flip; on heads, the dulling level goes up by 1 (maximum 2) and each level removes 1 damage per weapon die. Only a Field Smith can sharpen it — see [[08 - Damage, Weapons and Armor]] |
| **Bow** (Piercing ranged) | Hit range **40m** — the longest range among ranged weapons | Requires both hands — incompatible with a shield (see [[09 - Shields]]). Requires a quiver: 2 fixed inventory slots (see [[25 - Inventory and Equipment]]) |
| **Discus** (Slashing ranged) | No disadvantage when attacking a target engaged in melee (cancels universal rule no. 1 of [[07 - Combat — Structure and Actions]]) | Hit range **10m** — much shorter than the Bow. 2 discuses carried for free, then 0.5 inventory slot per extra discus (see [[25 - Inventory and Equipment]]) |

| **Sling** (Blunt ranged) | Hit range **20m**. Free and unlimited ammunition (pebbles that can be picked up anywhere, no inventory slot — see [[25 - Inventory and Equipment]]) | Automatically alerts any enemy within earshot — impossible to use in an ambush or for a first stealth attack |

**Standard contact range:** melee weapons (Sword, Club, Spear) work at **0m** (direct contact). The Spear no longer has extended reach.

**Table design principle: power symmetry per weapon, not between weapons.** Each bonus and its associated penalty are calibrated to balance each other **within a single weapon** (e.g. Sling: permanent bonus ↔ permanent penalty; Spear: permanent bonus, but a purely situational penalty because the bonus itself is minor in scale). There is **no intention** of aligning the nature (permanent/situational) of the bonuses/penalties across the 6 weapons — only of ensuring that each weapon, taken in isolation, stays balanced between its own bonus and its own penalty.

**Sling — bonus/penalty both permanent, assumed decision:** unlike the other weapons (situational penalties: enclosed space for the Spear, target in melee for the Bow, Dash for the Club), the Sling's penalty (never an ambush/stealth attack) is constant. This is judged balanced because its bonus (free, unlimited ammunition, no inventory slot) is also constant — inventory management being a constraint present enough in the game for this permanent bonus to carry real weight against a permanent penalty.

**Club / Spear effects on armor:** they apply **symmetrically** depending on who strikes, not on who wears the armor or weapon — an enemy armed with a Club or Spear triggers them against a player's armor. A player who wields a Club themselves has no effect on their own armor.

**Discus:** the old "ignores shields" bonus is replaced by the absence of a melee disadvantage, offset by ammunition management.

**Sword:** where Club and Spear act **against armor**, the Sword **sets up a decisive blow**: its Opening works against any enemy, with or without armor, with or without blood. In exchange, it **dulls** and depends on a Field Smith to be sharpened (see [[08 - Damage, Weapons and Armor]]). The Opening also applies to duelist enemies against PCs (see [[07 - Combat — Structure and Actions#Opening (Sword)|Opening]]).

See also [[07 - Combat — Structure and Actions]] for the 2 universal weapon-handling rules (ranged disadvantage in melee, equipment-change cost) that apply in addition to this table.

## Rules

- **First Style: free**, starts at **3d6**
- **Additional Style:** 4 Shards + narrative investment (a repeatable Perk)
- **No sub-domains or Mastery** on Combat Styles (unlike the 6 base skills, see [[11 - Sub-domains, Mastery and Expertise]])
- **Independent** of the 6 base skills in their progression

## Style Progression

**Each die costs the amount of its line.**

| Tier | Cost per die | Tier total | Cumulative from 3d6 |
|---|---|---|---|
| 3d6 → 5d6 | 2 Shards | 4 | 4 |
| 5d6 → 7d6 | 4 Shards | 8 | 12 |
| 7d6 → 9d6 | 6 Shards | 12 | 24 |
| 9d6 → 10d6 | **8 Shards** | 8 | 32 |

See [[17 - Myth Shards — Complete Economy]] for the full economy table.

## Damage Formula

`Damage = weapon die/dice + (Style score ÷ 2, rounded down)`

See [[08 - Damage, Weapons and Armor]] for the full weapon table, and [[07 - Combat — Structure and Actions]] for resolving the attack roll and the universal weapon-handling rules.

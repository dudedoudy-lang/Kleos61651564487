# 08 — Damage, Weapons and Armor

---

## Player Damage Formula

> **Previous version:** weapon die/dice only (1d6, 2d6, 3d6 by quality).
> **Current version:**

**`Damage = weapon die/dice + (Combat Style score ÷ 2, rounded down)`**

The [[13 - Combat Styles|Combat Style]] score = the number of dice in that skill. The division by 2 is deliberate: it tempers the fact that investing in Style improves both reliability (hitting) AND damage.

*Example: Style at 4d6, common weapon (1d6) → damage = 1d6 + (4÷2) = 1d6+2*

Successes obtained **beyond the required threshold** add **no damage**: an attack hits or misses. Only the critical from the [[07 - Combat — Structure and Actions#Opening (Sword)|Opening]] modifies the weapon's dice.

See [[07 - Combat — Structure and Actions]] for resolving the attack roll, and [[23 - Enemies — Ranks and Calibration]] for the equivalent formula on the enemy side.

## Weapon Quality Table

Two independent axes: **die type** (quality) and **number of dice** (rarity/rank).

| Tier | 1 die | 2 dice | 3 dice | 4 dice (late game) |
|---|---|---|---|---|
| **d6** | Common | Quality I | Quality II | Quality III |
| **d8** | Fair | Quality I+ | Quality II+ | Quality III+ |
| **d10** | Good | Quality I++ | Quality II++ | Quality III++ |
| **d12** | Exceptional | Quality I max | Quality II max | **Quality IV — absolute peak** |

The 4-dice tier is **extremely hard to reach** — a major narrative investment or an advanced [[18 - Sponsors and Causality Points|Sponsor]] relationship.

**Unarmed:** 1d3 (or 1d6 with the **Brawler** Perk — see [[14 - Purchasable Perks]]).

## Armor — How It Works

> **Previous version:** bonus armor HP (+2 / +4 / +6) absorbed before Endurance, plus Defense (removal of enemy attack dice).
> **Current version:** two statistics, **Durability** and **Absorption**. The Defense system disappears.

- **Durability**: the armor's integrity. Each attack that hits removes its **raw damage** from Durability.
- **Absorption**: a value **subtracted from the damage that reaches Endurance**. Absorption **never** reduces the damage applied to Durability.
- Absorption **decreases in steps** according to the remaining Durability. At 0 Durability, the armor is **destroyed** (Absorption 0) until repaired.
- Armor is a single object: no separate pieces. It never regenerates on its own at rest.

*Example: armor Durability 30 / Absorption 6, attack of 18 → Durability 30 → 12; Endurance takes 18 − 6 = 12.*

| Rank | Access | Durability | Durability steps → Absorption |
|---|---|---|---|
| **Light** | Default — everyone | **8** | 8-6 → **2** · 5-3 → **1** · 2-1 → **0** · 0: destroyed |
| **Medium** | "Medium Armor" Perk (4 Shards) | **14** | 14-10 → **3** · 9-5 → **2** · 4-1 → **1** · 0: destroyed |
| **Heavy** | "Heavy Armor" Perk | **20** | 20-14 → **4** · 13-7 → **2** · 6-1 → **1** · 0: destroyed |

> Values set after discussion; to be calibrated in playtesting. Enemy armor by rank is not yet defined (see [[23 - Enemies — Ranks and Calibration]]).

## Weapon Effects on Armor

> See [[13 - Combat Styles]] for the full table of bonuses/penalties per weapon.

Melee weapons have a **function** against armor, not just bigger numbers:

| Weapon | Effect on armor |
|---|---|
| **Club** | Damage dealt to the armor's **Durability** is **×2** (Absorption and damage to Endurance are still calculated on normal damage) |
| **Spear** | **Ignores half of the armor's Absorption** (rounded down) |
| **Sword** | No effect on armor: its role is the **Opening** (see [[07 - Combat — Structure and Actions#Opening (Sword)\|Opening]]), independent of armor and the bestiary |
| **Bow, Sling, Discus** | Standard armor behavior, no special effect |

These effects apply **symmetrically** depending on who strikes: an enemy armed with a Club or Spear triggers them against a player's armor.

**Repair:** blacksmith in town, or the **Field Smith** Perk (at long rest, depending on tier — see [[14 - Purchasable Perks]]). The **Sword** is sharpened the same way (see "Sword Dulling" below).

**Field Smith — limit:** can only restore full Durability to **a single piece of equipment per long rest** (armor, shield, or sword sharpening combined — see [[09 - Shields]] and [[20 - Long Rest — Interruption and Securing]]).

## Sword Dulling

> The Sword's penalty (see [[13 - Combat Styles]]), in exchange for the [[07 - Combat — Structure and Actions#Opening (Sword)|Opening]]: the blade wears down.

- **Dulling level** from **0 to 2**, noted on the sheet. Each level removes **1 damage per weapon die** (damage never below 0).
- At the end of each combat in which the Sword was used: **coin flip**. On heads, the level goes up by 1 (maximum 2).
- **Sharpening**: only a **Field Smith**, from tier 1 (see [[14 - Purchasable Perks]]), can bring the Sword back to 0, at long rest, with the **smith's kit** and a **successful Strength roll** (like armor repair). A blacksmith in town can also do it.
- Sharpening counts toward the limit of **one object per long rest** (see above).
- Enemies have **no** dulling.

*Example: Sword 2d6 at level 2 → damage = 2d6 − 4 + Style ÷ 2.*

> ⚠️ **To confirm**: cap at 2 levels; blacksmith in town; damage never negative (minimum 0); Strength roll threshold = 1 success.

See [[25 - Inventory and Equipment]] for managing worn vs. packed equipment.

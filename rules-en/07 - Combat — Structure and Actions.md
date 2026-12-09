# 07 — Combat — Structure and Actions

---

## Initiative

At the start of combat, each participant (PC and NPC) rolls their Instinct d6 pool and adds the result to their Instinct score (number of dice in the pool) to get a total. The turn order is set **once, for the whole combat**, from highest total to lowest. Tie: broken with the d12 ([[03 - The Fate Die]]).

Each position in this order belongs to the **side** of the participant who earned it, not to the specific individual. On its turn, a side freely chooses which of its members still in the fight, **who has not yet acted this round**, acts at that position. Each combatant acts **only once per round** (plus their extra action at 2 HP); a side can therefore advance or delay a character, and change the order each round, but never have one act twice in the same round.

- **Character fallen in combat** ([[06 - Wounds]], [[19 - Death, Critical Wound and Stabilization]]): their side permanently loses their position in the order.
- **Character out of combat but stabilized** (Path A, see [[19 - Death, Critical Wound and Stabilization]]): keeps their position, usable for their own rolls or to coordinate allies tactically (advice, encouragement, with no direct mechanical impact — consistent with their already-defined state).
- **Reinforcement mid-combat**: rolls their own Instinct roll on arrival and slots into the existing order at the matching position.


## Turn Structure

| Element            | Description                                  | Cost |
| ------------------ | -------------------------------------------- | ---- |
| **Main action**    | Attack ([[13 - Combat Styles]]               | active use of a skill OR universal action |
| **Movement**       | Standard movement: **8 meters** per round    | 0 HP |
| **Extra action**   | Second action in the same turn               | **2 HP** (see [[05 - Endurance and Hit Points]]) |

## Universal Combat Actions

| Action | Roll? | Effect |
| ------ | ----- | ------ |
| **Push / Pull** | Yes — Strength | Push back an adjacent enemy or move an object/ally |
| **Help** | No | +1 Blood die on an ally's next roll |
| **Fall back** | No | Disengage from melee (see [[#Melee Contact]]) |
| **Restrain (Agility)** | Yes — Agility | On success: target's speed reduced to 0; attacks against it benefit from an advantage (-1 required success, with no further effect if the threshold is already at the minimum of 1 — see [[02 - Resolution System — The Blood]]); its own attacks suffer a disadvantage (+1 required success), except against the creature holding it (no penalty in that case). The target can spend an action to try to break free (Strength or Agility roll, their choice) |
| Stabilize a fallen ally (Knowledge) | Yes — at least 1 success required (the GM may adjust this threshold) | In physical contact, on an ally with a Critical Wound — stabilizes/revives, see [[19 - Death, Critical Wound and Stabilization]] |
| Ready an action | No | Prepare an action with a specific trigger; if it doesn't trigger, the action is lost at the start of the turn |
| Dash | No | Adds +X meters of movement equal to the Agility bonus (costs both actions of the round if a Club is equipped — see [[13 - Combat Styles]]) |
| **Change weapon/equipment** | No | Change main weapon or equipment (weapon, shield) during combat — an action like any other: free if it is the turn's main action, **2 HP** if it is the extra action (same rule as any other action, see table above), except drawing a weapon already in hand (always free) — see [[13 - Combat Styles]] for the associated universal rules |

The sub-domains used by these actions (Intimidation, Restrain, Medicine) fall under the [[11 - Sub-domains, Mastery and Expertise]] system.

## Melee Contact

In melee, a fighter adjacent to an enemy may move, provided they stay adjacent to each of the enemies they are in contact with.

- **Disengaging** (**Fall back**, as an action or extra action) allows them to leave.
- A single disengagement applies to **all** enemies, and the fighter can no longer be blocked until the end of the turn.
- **Forced movement** disengages.
- A **prone or neutralized** enemy holds no one back.

## Attack

Resolution: a roll on the relevant **[[13 - Combat Styles|Combat Style]]**. An enemy hits if it gets **at least 1 success** (no opposed roll on the player's side except against Legendaries — see [[23 - Enemies — Ranks and Calibration]]).

A player may also attempt a [[21 - Narrative and Indirect Attacks|narrative or indirect attack]] instead of a standard Style attack.

### Opening (Sword)

1. A Sword attack against a target without an Opening **opens its guard**, whether it hits or not. Each duelist has only **one** active Opening: opening a new one moves the old one.
2. The **next attack** against the opened target, by anyone, **consumes** the Opening, whether it hits or not. If it hits, it is **critical**: the weapon's dice at maximum, plus Style ÷ 2 (rounded down).
3. A Sword attack against an already opened target consumes the Opening and does not open a new one: a duelist **opens or exploits**, never both with the same attack.
4. If not consumed, the Opening closes at the **end of the duelist's next turn**, even if they have fallen in the meantime.
5. Only attacks made with a **Combat Style** count (melee, Bow, Sling, Discus). [[21 - Narrative and Indirect Attacks|Indirect attacks]] and magic neither consume the Opening nor benefit from it.
6. The rule is **symmetrical**: an enemy armed with a Sword opens a PC's guard in the same way. [[#Universal Combat Actions|Push / Pull]] is the only way to pull an ally out of the enemy's reach.

See [[13 - Combat Styles]] for the Sword's role among the weapons and its penalty (dulling, detailed in [[08 - Damage, Weapons and Armor]]).

## Universal Weapon-Handling Rules

> System validated orally, set down in writing here for the first time. See [[13 - Combat Styles]] for the bonuses/penalties specific to each representative weapon (Spear, Club, Sword, Bow, Discus, Sling), which apply in addition to the rules below.

1. **Ranged attack against a target in melee:** any ranged weapon suffers a disadvantage of **+1 required success** ("required successes" lever, see [[02 - Resolution System — The Blood]]) when attacking a target engaged in melee.
2. **Changing weapon or main equipment** (weapon, shield): an action like any other — free as the turn's main action, **2 HP** if used as the extra action (same rule as any other action, see table above and [[05 - Endurance and Hit Points]]) — **except drawing a weapon already in hand**, which is always free. Also formalized as an entry in the Universal Combat Actions table above.

## Armor and Shields

The old **Defense** rule (−1/−2 enemy attack dice) is removed. Armor works through **Durability** and **Absorption** (see [[08 - Damage, Weapons and Armor]]).

**Blocking with a shield** (**Shield Mastery** Perk): Constitution roll on an attack that hits — on success, the shield absorbs the damage up to its remaining Durability; on failure, it loses Durability without absorbing anything (see [[09 - Shields]]).

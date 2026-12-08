# 06 — Wounds

---

3 Wound boxes. Triggered when [[05 - Endurance and Hit Points|Endurance]] falls to **0**, for whatever reason.

## Anti-One-Shot Principle

**As long as at least one Wound box is free, a character can never die in a single blow**, whatever the size of the damage. A blow even far above the remaining Endurance drops the character to 0 and triggers the Wound mechanism — never an instant death. Direct death is only possible once all the boxes are used up (see [[19 - Death, Critical Wound and Stabilization]]).

## Trigger

At 0 Endurance:
1. Tick the next available Wound box
2. Immediately recover **half of the effective Endurance pool** (rounded down)
3. Roll the die for the affected skill (see below)

## Random Penalty on Skills

Each time a Wound is ticked, roll a die whose number of faces = the number of skills available to that character. The skill drawn loses 1 Blood die.

**Validated:** the draw includes all of the character's skills — the 6 [[10 - Skills — General Architecture|base skills]], the [[13 - Combat Styles|Combat Style(s)]], and Magic if unlocked (see [[16 - Myth Fragments]]). The die used = a number of faces equal to the total number of skills currently available.

| Wound              | State    | Dice rolled | Effect |
| ------------------ | -------- | ----------- | ------ |
| **1 — Hindered**   | Light    | 1 die       | 1 skill loses 1 Blood die |
| **2 — Serious**    | Severe   | 2 dice      | 1 skill loses 2 Blood dice |
| **3 — Critical**   | Mortal   | 3 dice      | 1 skill loses 3 Blood dice + out of combat (see [[19 - Death, Critical Wound and Stabilization]]) |

## Recovering from Wounds

| Wound | Condition | Time |
|---|---|---|
| 1 | Safe zone | One night |
| 2 | Safe zone + basic care | 2-3 days |
| 3 | Safe zone + serious care | 1 week minimum |

Disrupted long rest: no Wound recovered (see [[20 - Long Rest — Interruption and Securing]]).

## Healing Wounds

> **Previous version:** 2 Shards healed all Wounds at once.
> **Current version:** **2 Shards reduce severity by 1 step** through the **Divine Heal** Perk (Critical → Serious → Hindered → gone). Fixed cost per step, no variation (see [[17 - Myth Shards — Complete Economy]]).

| Method                        | Cost                                | Effect |
| ----------------------------- | ----------------------------------- | ------ |
| **Divine Heal Perk**          | **2 Shards = -1 severity step**     | Critical→Serious, or Serious→Hindered, or Hindered→gone |
| **Rest in a safe zone**       | Time (see table above)              | Heals according to severity |
| **Healing Fragment**          | 1 pool activation                   | Heals 1 Wound whose level ≤ the Fragment's stage (see [[16 - Myth Fragments]]) |
| **Healing through Knowledge** | Short rest only                     | Roll X dice (X = Knowledge score); each 6 = 6 HP recovered, distributable between oneself and allies; all dice consumed whether they succeed or not. In combat, Knowledge (Medicine) is only used to raise a fallen ally (see [[19 - Death, Critical Wound and Stabilization]]) |

## See also
- [[23 - Enemies — Ranks and Calibration]] — parallel Wound mechanism for enemies

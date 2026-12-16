import {
  COATS,
  coatOf,
  carryOf,
  hatOf,
  scarfOf,
  type CarryId,
  type CoatId,
  type HatId,
  type ScarfId,
} from "@/game/data/npc-traits";
import { createRng, type Rng } from "@/lib/random";

/** Target generation and identification (MVP_PROMPT §6.8). */

export interface Appearance {
  coat: CoatId;
  hat: HatId;
  scarf: ScarfId;
  carry: CarryId;
  /** Height scale, 0.95–1.08. */
  height: number;
  /** Index into SKIN_TONES. */
  skin: number;
}

export type Accessory =
  | { kind: "hat"; value: Exclude<HatId, "none"> }
  | { kind: "scarf"; value: Exclude<ScarfId, "none"> };

export interface TargetDescription {
  coat: CoatId;
  accessory: Accessory;
  carry: Exclude<CarryId, "none">;
}

export interface GeneratedCrowd {
  appearances: Appearance[];
  targetIndex: number;
  description: TargetDescription;
}

const HAT_VALUES = ["beanie", "cap", "tall"] as const;
const SCARF_VALUES = ["red", "blue", "green"] as const;
const CARRY_VALUES = ["briefcase", "bag"] as const;
/** Decoys that deliberately share two of the three described traits. */
const NEAR_MISS_DECOYS = 6;

function weighted<T>(rng: Rng, items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rng.next() * total;
  for (const [v, w] of items) {
    if ((r -= w) < 0) return v;
  }
  return items[items.length - 1][0];
}

function randomAppearance(rng: Rng): Appearance {
  return {
    coat: rng.pick(COATS).id,
    hat: weighted<HatId>(rng, [
      ["none", 4],
      ["beanie", 2],
      ["cap", 2],
      ["tall", 1],
    ]),
    scarf: weighted<ScarfId>(rng, [
      ["none", 5],
      ["red", 1.5],
      ["blue", 1.5],
      ["green", 1.5],
    ]),
    carry: weighted<CarryId>(rng, [
      ["none", 5],
      ["briefcase", 2.5],
      ["bag", 2.5],
    ]),
    height: rng.range(0.95, 1.08),
    skin: rng.int(0, 2),
  };
}

export function matchesDescription(a: Appearance, d: TargetDescription): boolean {
  const acc =
    d.accessory.kind === "hat" ? a.hat === d.accessory.value : a.scarf === d.accessory.value;
  return a.coat === d.coat && acc && a.carry === d.carry;
}

const otherThan = <T>(rng: Rng, values: readonly T[], not: T): T =>
  rng.pick(values.filter((v) => v !== not));

/**
 * Seeded crowd with exactly one person matching the target description.
 * Several decoys share two of the three traits so the description must be
 * read in full.
 */
export function generateCrowd(seed: number, count: number): GeneratedCrowd {
  const rng = createRng((seed ^ 0xc0ffee) >>> 0);
  const appearances = Array.from({ length: count }, () => randomAppearance(rng));
  const targetIndex = rng.int(0, count - 1);
  const target = appearances[targetIndex];

  const accessory: Accessory =
    rng.next() < 0.5
      ? { kind: "hat", value: target.hat !== "none" ? target.hat : rng.pick(HAT_VALUES) }
      : { kind: "scarf", value: target.scarf !== "none" ? target.scarf : rng.pick(SCARF_VALUES) };
  if (accessory.kind === "hat") target.hat = accessory.value;
  else target.scarf = accessory.value;
  const carry = target.carry !== "none" ? target.carry : rng.pick(CARRY_VALUES);
  target.carry = carry;
  const description: TargetDescription = { coat: target.coat, accessory, carry };

  // Near-miss decoys: same coat + carry with a different accessory, or same
  // coat + accessory with a different carried item.
  const others = rng.shuffle(appearances.map((_, i) => i).filter((i) => i !== targetIndex));
  others.slice(0, NEAR_MISS_DECOYS).forEach((i, k) => {
    const a = appearances[i];
    a.coat = description.coat;
    if (k % 2 === 0) {
      a.carry = carry;
      if (accessory.kind === "hat") a.hat = otherThan(rng, HATS_WITH_NONE, accessory.value);
      else a.scarf = otherThan(rng, SCARVES_WITH_NONE, accessory.value);
    } else {
      if (accessory.kind === "hat") a.hat = accessory.value;
      else a.scarf = accessory.value;
      a.carry = otherThan(rng, CARRIES_WITH_NONE, carry);
    }
  });

  // Guarantee uniqueness: any accidental full match swaps its carried item.
  appearances.forEach((a, i) => {
    if (i !== targetIndex && matchesDescription(a, description)) {
      a.carry = otherThan(rng, CARRIES_WITH_NONE, carry);
    }
  });

  return { appearances, targetIndex, description };
}

const HATS_WITH_NONE: readonly HatId[] = ["none", ...HAT_VALUES];
const SCARVES_WITH_NONE: readonly ScarfId[] = ["none", ...SCARF_VALUES];
const CARRIES_WITH_NONE: readonly CarryId[] = ["none", ...CARRY_VALUES];

export interface TraitChip {
  kind: "coat" | "hat" | "scarf" | "carry";
  id: string;
  label: string;
}

export function targetTraits(d: TargetDescription): TraitChip[] {
  return [
    { kind: "coat", id: d.coat, label: coatOf(d.coat).label },
    d.accessory.kind === "hat"
      ? { kind: "hat", id: d.accessory.value, label: hatOf(d.accessory.value).label }
      : { kind: "scarf", id: d.accessory.value, label: scarfOf(d.accessory.value).label },
    { kind: "carry", id: d.carry, label: carryOf(d.carry).label },
  ];
}

/** e.g. "Grey coat · red scarf · briefcase". */
export function describeTarget(d: TargetDescription): string {
  return targetTraits(d)
    .map((t, i) => (i === 0 ? t.label : t.label.toLowerCase()))
    .join(" · ");
}

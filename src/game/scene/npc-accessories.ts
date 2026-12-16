import {
  BoxGeometry,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from "three";
import type { AccessoryId } from "@/game/assets/registry";
import { carryOf, HAT_COLOR, scarfOf } from "@/game/data/npc-traits";
import type { Appearance } from "@/game/systems/target";

/**
 * Identification accessories shared by the primitive and model crowds.
 * Deliberately oversized (stylised) so they read through an 8x scope at
 * 300+ m: identification is the core of the game.
 */
export interface AccessorySpec {
  geometry: () => BufferGeometry;
  /** Colour for this NPC, or null if they don't wear it. */
  color: (a: Appearance) => string | null;
}

export const ACCESSORIES: Record<AccessoryId, AccessorySpec> = {
  beanie: {
    geometry: () => new SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    color: (a) => (a.hat === "beanie" ? HAT_COLOR : null),
  },
  cap: {
    geometry: () => new CylinderGeometry(0.22, 0.22, 0.07, 10).translate(0, 0, -0.06),
    color: (a) => (a.hat === "cap" ? HAT_COLOR : null),
  },
  tall: {
    geometry: () => new CylinderGeometry(0.14, 0.15, 0.42, 10),
    color: (a) => (a.hat === "tall" ? HAT_COLOR : null),
  },
  scarf: {
    geometry: () => new TorusGeometry(0.19, 0.1, 6, 12).rotateX(Math.PI / 2),
    color: (a) => (a.scarf === "none" ? null : scarfOf(a.scarf).color),
  },
  briefcase: {
    geometry: () => new BoxGeometry(0.14, 0.42, 0.6),
    color: (a) => (a.carry === "briefcase" ? carryOf("briefcase").color : null),
  },
  bag: {
    geometry: () => new BoxGeometry(0.3, 0.52, 0.44),
    color: (a) => (a.carry === "bag" ? carryOf("bag").color : null),
  },
};

export const ACCESSORY_IDS = Object.keys(ACCESSORIES) as AccessoryId[];

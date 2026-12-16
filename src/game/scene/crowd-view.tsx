"use client";

import { useFrame } from "@react-three/fiber";
import { Component, Suspense, useRef, type ReactNode, type RefObject } from "react";
import type { Mesh } from "three";
import { getAsset } from "@/game/assets/registry";
import { MARK_RING_COLOR } from "@/game/data/npc-traits";
import type { MissionSim } from "@/game/systems/mission-sim";
import type { Appearance } from "@/game/systems/target";
import { CrowdModels } from "./crowd-models";
import { CrowdPrimitives } from "./crowd-primitives";

export interface CrowdViewProps {
  simRef: RefObject<MissionSim>;
  /** One per NPC, in crowd order (fixed for this mission). */
  appearances: readonly Appearance[];
  /** False on the "Low" quality preset: instanced placeholder people (a few draw calls). */
  detailed?: boolean;
}

/** Falls back to primitive people if the character model fails to load or bind. */
class ModelFallback extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.warn("Character model unavailable, using placeholders:", error.message);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Draws the crowd with whatever the "npc" asset entry says, plus the mark ring. */
export function CrowdView({ simRef, appearances, detailed = true }: CrowdViewProps) {
  const asset = getAsset("npc");
  const primitives = <CrowdPrimitives simRef={simRef} appearances={appearances} />;
  return (
    <>
      {asset.kind === "character" && detailed ? (
        <ModelFallback fallback={primitives}>
          <Suspense fallback={primitives}>
            <CrowdModels simRef={simRef} appearances={appearances} rig={asset.rig} />
          </Suspense>
        </ModelFallback>
      ) : (
        primitives
      )}
      <MarkRing simRef={simRef} />
    </>
  );
}

/** Subtle ring under a correctly marked target. */
function MarkRing({ simRef }: { simRef: RefObject<MissionSim> }) {
  const ring = useRef<Mesh>(null);
  useFrame(() => {
    const r = ring.current;
    const sim = simRef.current;
    if (!r || !sim.crowd) return;
    const marked = sim.crowd.npcs.find((n) => n.id === sim.markedId);
    r.visible = !!marked && marked.state !== "down";
    if (marked) r.position.set(marked.x, sim.crowd.groundY + 0.04, marked.z);
  });
  return (
    <mesh ref={ring} visible={false} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.55, 0.7, 24]} />
      <meshBasicMaterial color={MARK_RING_COLOR} transparent opacity={0.8} />
    </mesh>
  );
}

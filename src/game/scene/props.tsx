"use client";

import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import { SCENE_COLORS, type SceneLayout } from "@/game/data/scenes";
import type { HeightFn } from "@/game/systems/terrain";

/** Road ribbon that follows the terrain ("road" in the asset registry). */
function Road({ road, heightAt }: { road: SceneLayout["road"]; heightAt: HeightFn }) {
  const geometry = useMemo(() => {
    const step = 5;
    const n = Math.floor((road.halfLength * 2) / step) + 1;
    const positions = new Float32Array(n * 2 * 3);
    const indices: number[] = [];
    for (let i = 0; i < n; i++) {
      const x = -road.halfLength + i * step;
      for (let side = 0; side < 2; side++) {
        const z = road.z + (side === 0 ? -road.width / 2 : road.width / 2);
        positions.set([x, heightAt(x, z) + 0.06, z], (i * 2 + side) * 3);
      }
      if (i > 0) {
        const a = (i - 1) * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }, [road, heightAt]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshLambertMaterial color={SCENE_COLORS.road} />
    </mesh>
  );
}

/** Box cabin with a snowy pyramid roof ("cabin" in the asset registry). */
function Cabin({ cabin, y }: { cabin: SceneLayout["cabins"][number]; y: number }) {
  const { w, d, h } = cabin;
  const roofH = h * 0.6;
  return (
    <group position={[cabin.x, y, cabin.z]} rotation={[0, cabin.rotation, 0]}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, h, d]} />
        <meshLambertMaterial color={SCENE_COLORS.cabinWall} />
      </mesh>
      <mesh
        position={[0, h + roofH / 2, 0]}
        rotation={[0, Math.PI / 4, 0]}
        scale={[w * 0.75, 1, d * 0.75]}
      >
        <coneGeometry args={[1, roofH, 4]} />
        <meshLambertMaterial color={SCENE_COLORS.cabinRoof} />
      </mesh>
    </group>
  );
}

/** Stone well landmark in the clearing ("well" in the asset registry). */
function Well({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[1.2, 1.3, 1, 10]} />
        <meshLambertMaterial color={SCENE_COLORS.stone} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, 1.5, 0]}>
          <boxGeometry args={[0.15, 2, 0.15]} />
          <meshLambertMaterial color={SCENE_COLORS.trunk} />
        </mesh>
      ))}
      <mesh position={[0, 2.8, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.6, 1, 1.6]}>
        <coneGeometry args={[1, 0.9, 4]} />
        <meshLambertMaterial color={SCENE_COLORS.cabinRoof} />
      </mesh>
    </group>
  );
}

export function Props({ layout, heightAt }: { layout: SceneLayout; heightAt: HeightFn }) {
  return (
    <>
      <Road road={layout.road} heightAt={heightAt} />
      {layout.cabins.map((c, i) => (
        <Cabin key={i} cabin={c} y={heightAt(c.x, c.z)} />
      ))}
      <Well x={layout.well.x} y={heightAt(layout.well.x, layout.well.z)} z={layout.well.z} />
    </>
  );
}

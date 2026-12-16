"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { ConeGeometry, CylinderGeometry, type InstancedMesh, Object3D } from "three";
import { SCENE_COLORS } from "@/game/data/scenes";
import type { TreeInstance } from "@/game/systems/terrain";

const TRUNK_H = 2.4;
const CROWN_H = 9;

/**
 * Instanced placeholder pines ("pine-tree" in the asset registry): one draw
 * call for all crowns and one for all trunks.
 */
export function Trees({ trees }: { trees: TreeInstance[] }) {
  const crowns = useRef<InstancedMesh>(null);
  const trunks = useRef<InstancedMesh>(null);

  const crownGeo = useMemo(
    () => new ConeGeometry(2.6, CROWN_H, 7).translate(0, TRUNK_H + CROWN_H / 2, 0),
    [],
  );
  const trunkGeo = useMemo(
    () => new CylinderGeometry(0.25, 0.35, TRUNK_H, 5).translate(0, TRUNK_H / 2, 0),
    [],
  );

  useLayoutEffect(() => {
    if (!crowns.current || !trunks.current) return;
    const o = new Object3D();
    trees.forEach((t, i) => {
      // Sink slightly so trunks never float on slopes.
      o.position.set(t.x, t.y - 0.3, t.z);
      o.rotation.set(0, t.rotation, 0);
      o.scale.setScalar(t.scale);
      o.updateMatrix();
      crowns.current!.setMatrixAt(i, o.matrix);
      trunks.current!.setMatrixAt(i, o.matrix);
    });
    for (const m of [crowns.current, trunks.current]) {
      m.count = trees.length;
      m.instanceMatrix.needsUpdate = true;
      // Bounds must cover all instances, not just the base geometry, or culling breaks.
      m.computeBoundingSphere();
    }
  }, [trees]);

  useLayoutEffect(
    () => () => {
      crownGeo.dispose();
      trunkGeo.dispose();
    },
    [crownGeo, trunkGeo],
  );

  return (
    <>
      <instancedMesh ref={crowns} args={[crownGeo, undefined, trees.length]}>
        <meshLambertMaterial color={SCENE_COLORS.pine} />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[trunkGeo, undefined, trees.length]}>
        <meshLambertMaterial color={SCENE_COLORS.trunk} />
      </instancedMesh>
    </>
  );
}

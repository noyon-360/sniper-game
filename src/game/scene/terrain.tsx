"use client";

import { useEffect, useMemo } from "react";
import { BufferAttribute, Color, PlaneGeometry } from "three";
import type { TerrainConfig } from "@/game/data/scenes";
import type { HeightFn } from "@/game/systems/terrain";

export interface TerrainProps {
  config: TerrainConfig;
  heightAt: HeightFn;
  lowColor: string;
  highColor: string;
}

/** Heightfield mesh displaced by the shared height function, tinted by altitude. */
export function Terrain({ config, heightAt, lowColor, highColor }: TerrainProps) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(config.size, config.size, config.segments, config.segments);
    g.rotateX(-Math.PI / 2);
    g.translate(config.center[0], 0, config.center[1]);
    const pos = g.attributes.position;
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = heightAt(pos.getX(i), pos.getZ(i));
      pos.setY(i, y);
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
    const low = new Color(lowColor);
    const high = new Color(highColor);
    const c = new Color();
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      // Ease toward the bright tone so most snow reads white, hollows slightly blue.
      const t = Math.pow((pos.getY(i) - min) / (max - min || 1), 0.6);
      c.copy(low)
        .lerp(high, t)
        .toArray(colors, i * 3);
    }
    g.setAttribute("color", new BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [config, heightAt, lowColor, highColor]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

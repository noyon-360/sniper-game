"use client";

import { useEffect, useMemo } from "react";
import { BackSide, Color, ShaderMaterial } from "three";
import type { LightingPreset } from "@/game/data/scenes";

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 top;
  uniform vec3 horizon;
  uniform vec3 bottom;
  varying vec3 vDir;
  void main() {
    float h = vDir.y;
    vec3 c = h > 0.0 ? mix(horizon, top, pow(h, 0.55)) : mix(horizon, bottom, pow(-h, 0.4));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Gradient sky dome + fog + lights for a time-of-day preset. */
export function SkyAndLights({ lighting }: { lighting: LightingPreset }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          top: { value: new Color() },
          horizon: { value: new Color() },
          bottom: { value: new Color() },
        },
        vertexShader,
        fragmentShader,
        side: BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );

  useEffect(() => {
    material.uniforms.top.value.set(lighting.skyTop);
    material.uniforms.horizon.value.set(lighting.skyHorizon);
    material.uniforms.bottom.value.set(lighting.skyBottom);
  }, [material, lighting]);

  useEffect(() => () => material.dispose(), [material]);

  const el = (lighting.sunElevation * Math.PI) / 180;
  const az = (lighting.sunAzimuth * Math.PI) / 180;
  const sun: [number, number, number] = [
    Math.sin(az) * Math.cos(el) * 500,
    Math.sin(el) * 500,
    -Math.cos(az) * Math.cos(el) * 500,
  ];

  return (
    <>
      <color attach="background" args={[lighting.fogColor]} />
      <fogExp2 attach="fog" args={[lighting.fogColor, lighting.fogDensity]} />
      <mesh material={material} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[3500, 32, 16]} />
      </mesh>
      <hemisphereLight args={[lighting.hemiSky, lighting.hemiGround, lighting.hemiIntensity]} />
      <directionalLight
        position={sun}
        color={lighting.sunColor}
        intensity={lighting.sunIntensity}
      />
    </>
  );
}

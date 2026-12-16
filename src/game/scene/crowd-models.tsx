"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import {
  AnimationMixer,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  Vector3,
  type AnimationAction,
  type AnimationClip,
  type BufferGeometry,
  type Material,
} from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterRig } from "@/game/assets/registry";
import { coatOf, DOWN_COLOR, SKIN_TONES } from "@/game/data/npc-traits";
import type { MissionSim } from "@/game/systems/mission-sim";
import type { Appearance } from "@/game/systems/target";
import { ACCESSORIES, ACCESSORY_IDS } from "./npc-accessories";

const FALL_S = 0.6;
const FADE_S = 1.2;
/** How fast (1/s) animation weights blend between idle / walk / run. */
const BLEND_RATE = 6;
const TAU = Math.PI * 2;

interface Character {
  root: Group;
  mixer: AnimationMixer;
  idle: AnimationAction;
  walk: AnimationAction;
  run: AnimationAction;
  /** Per-NPC materials with their base colour, faded to grey when down. */
  tinted: { material: Material & { color: Color }; base: Color }[];
  idleOffset: number;
}

type Colorable = Material & { color: Color };
const hasColor = (m: Material): m is Colorable => "color" in m && m.color instanceof Color;

function findClip(clips: AnimationClip[], name: string): AnimationClip {
  const clip = clips.find((c) => c.name === name);
  if (!clip) throw new Error(`Character clip "${name}" not found`);
  return clip;
}

/**
 * An anchor under `bone` whose frame matches the character root (metres,
 * +X right, -Z forward), so accessory offsets don't depend on how a rig's
 * bones are oriented or scaled.
 */
function anchorFor(bone: Object3D, rootInverse: Matrix4): Object3D {
  const anchor = new Object3D();
  const boneInRoot = new Matrix4().multiplyMatrices(rootInverse, bone.matrixWorld);
  const pos = new Vector3().setFromMatrixPosition(boneInRoot);
  anchor.matrixAutoUpdate = false;
  anchor.matrix.copy(boneInRoot.invert()).multiply(new Matrix4().makeTranslation(pos));
  bone.add(anchor);
  return anchor;
}

function buildCharacter(
  source: Object3D,
  clips: AnimationClip[],
  rig: CharacterRig,
  a: Appearance,
  geometries: Record<string, BufferGeometry>,
  index: number,
): Character {
  const root = new Group();
  const model = cloneSkinned(source);
  model.scale.setScalar(rig.scale);
  model.rotation.y = rig.yaw;
  root.add(model);

  const coat = new Color(coatOf(a.coat).color);
  const skin = new Color(SKIN_TONES[a.skin] ?? SKIN_TONES[0]);
  const tinted: Character["tinted"] = [];
  model.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const cloned = list.map((m: Material) => {
      const c = m.clone();
      if (!hasColor(c)) return c;
      if (rig.materials.coat.includes(m.name)) c.color.copy(coat);
      if (rig.materials.skin.includes(m.name)) c.color.copy(skin);
      tinted.push({ material: c, base: c.color.clone() });
      return c;
    });
    o.material = Array.isArray(o.material) ? cloned : cloned[0];
  });

  root.updateMatrixWorld(true);
  const rootInverse = root.matrixWorld.clone().invert();
  const anchors = new Map<string, Object3D>();
  for (const id of ACCESSORY_IDS) {
    const color = ACCESSORIES[id].color(a);
    if (color === null) continue;
    const { bone: key, offset } = rig.accessories[id];
    const boneName = rig.bones[key];
    let anchor = anchors.get(boneName);
    if (!anchor) {
      const bone = model.getObjectByName(boneName);
      if (!bone) throw new Error(`Character bone "${boneName}" not found`);
      anchor = anchorFor(bone, rootInverse);
      anchors.set(boneName, anchor);
    }
    const material = new MeshLambertMaterial({ color });
    tinted.push({ material, base: material.color.clone() });
    const mesh = new Mesh(geometries[id], material);
    mesh.position.set(offset[0], offset[1], offset[2]);
    anchor.add(mesh);
  }

  const mixer = new AnimationMixer(model);
  const action = (name: string, weight: number) => {
    const act = mixer.clipAction(findClip(clips, name));
    act.setEffectiveWeight(weight);
    act.play();
    return act;
  };
  return {
    root,
    mixer,
    idle: action(rig.clips.idle, 1),
    walk: action(rig.clips.walk, 0),
    run: action(rig.clips.run, 0),
    tinted,
    idleOffset: (index * 0.37) % 1,
  };
}

function blend(action: AnimationAction, target: number, dt: number) {
  const w = action.getEffectiveWeight();
  action.setEffectiveWeight(w + (target - w) * Math.min(1, dt * BLEND_RATE));
}

export interface CrowdModelsProps {
  simRef: RefObject<MissionSim>;
  appearances: readonly Appearance[];
  rig: CharacterRig;
}

/**
 * Rigged character crowd ("npc" asset of kind "character"). Each NPC is a
 * skinned clone with its own coat/skin tint and bone-attached accessories.
 * Clip time comes from the sim's walk phase so feet match ground speed and
 * a paused mission freezes the crowd.
 */
export function CrowdModels({ simRef, appearances, rig }: CrowdModelsProps) {
  // Meshopt-compressed files decode with three's bundled decoder (no CDN).
  const gltf = useGLTF(rig.url, false, true);

  const geometries = useMemo(
    () => Object.fromEntries(ACCESSORY_IDS.map((id) => [id, ACCESSORIES[id].geometry()])),
    [],
  );
  useEffect(() => () => Object.values(geometries).forEach((g) => g.dispose()), [geometries]);

  const characters = useMemo(
    () =>
      appearances.map((a, i) => buildCharacter(gltf.scene, gltf.animations, rig, a, geometries, i)),
    [gltf, rig, appearances, geometries],
  );
  useEffect(
    () => () =>
      characters.forEach((c) => {
        c.mixer.stopAllAction();
        c.tinted.forEach((t) => t.material.dispose());
      }),
    [characters],
  );

  const down = useMemo(() => new Color(DOWN_COLOR), []);

  useFrame((_, delta) => {
    const sim = simRef.current;
    const crowd = sim.crowd;
    if (!crowd) return;
    const dt = Math.min(delta, 0.1);
    crowd.npcs.forEach((n, i) => {
      const c = characters[i];
      if (!c) return;
      const h = n.appearance.height;
      const walking = n.state === "walking";
      const fleeing = n.state === "fleeing";
      const bob = walking || fleeing ? Math.abs(Math.sin(n.walkPhase)) * 0.03 : 0;
      const fall = n.state === "down" ? Math.min(1, n.downT / FALL_S) * (Math.PI / 2) : 0;
      c.root.position.set(n.x, crowd.groundY + bob, n.z);
      c.root.rotation.set(-fall, n.heading, 0, "YXZ");
      c.root.scale.setScalar(h);

      if (n.state !== "down") {
        blend(c.idle, walking || fleeing ? 0 : 1, dt);
        blend(c.walk, walking ? 1 : 0, dt);
        blend(c.run, fleeing ? 1 : 0, dt);
        const cycle = (((n.walkPhase / TAU) % 1) + 1) % 1;
        c.walk.time = cycle * c.walk.getClip().duration;
        c.run.time = cycle * c.run.getClip().duration;
        const idleDur = c.idle.getClip().duration;
        c.idle.time = ((sim.t / idleDur + c.idleOffset) % 1) * idleDur;
        c.mixer.update(0);
      }

      const fade = n.state === "down" ? Math.min(1, n.downT / FADE_S) * 0.8 : 0;
      if (fade > 0) for (const t of c.tinted) t.material.color.copy(t.base).lerp(down, fade);
    });
  });

  return (
    <group>
      {characters.map((c, i) => (
        <primitive key={i} object={c.root} />
      ))}
    </group>
  );
}

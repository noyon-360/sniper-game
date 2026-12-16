/**
 * Builds public/models/civilian.glb: an original low-poly, rigged civilian
 * with Idle / Walk / Run clips. Authored here (no third-party asset), so it is
 * ours to ship. Run: `node scripts/build-npc-model.mjs`.
 *
 * Conventions the game relies on (see ASSET_REGISTRY "npc"):
 * - 1.76 m tall at scale 1, feet at y = 0, facing -Z.
 * - Bones: Hips, Spine, Chest, Neck, Head, ArmL/ForearmL/HandL (and R), ThighL/ShinL/FootL (and R)
 * - Materials: Coat (tinted per NPC), Skin (tinted per NPC), Trousers, Boots.
 * - Clip time is driven from the crowd sim's walk phase: one clip = one gait cycle.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// GLTFExporter uses FileReader, which Node lacks.
globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((r) => {
      this.result = r;
      this.onloadend?.({ target: this });
      this.onload?.({ target: this });
    });
  }
  readAsDataURL(blob) {
    blob.arrayBuffer().then((r) => {
      this.result = `data:application/octet-stream;base64,${Buffer.from(r).toString("base64")}`;
      this.onloadend?.({ target: this });
      this.onload?.({ target: this });
    });
  }
};

/* ---------- Skeleton (bind pose, model-space joint positions) ---------- */
const J = {
  Hips: [0, 0.92, 0],
  Spine: [0, 1.06, 0],
  Chest: [0, 1.26, 0],
  Neck: [0, 1.47, 0],
  Head: [0, 1.53, 0],
  ArmL: [-0.24, 1.42, 0],
  ForearmL: [-0.25, 1.13, 0],
  HandL: [-0.25, 0.87, 0],
  ArmR: [0.24, 1.42, 0],
  ForearmR: [0.25, 1.13, 0],
  HandR: [0.25, 0.87, 0],
  ThighL: [-0.1, 0.9, 0],
  ShinL: [-0.1, 0.49, 0],
  FootL: [-0.1, 0.08, 0],
  ThighR: [0.1, 0.9, 0],
  ShinR: [0.1, 0.49, 0],
  FootR: [0.1, 0.08, 0],
};
const PARENT = {
  Spine: "Hips",
  Chest: "Spine",
  Neck: "Chest",
  Head: "Neck",
  ArmL: "Chest",
  ForearmL: "ArmL",
  HandL: "ForearmL",
  ArmR: "Chest",
  ForearmR: "ArmR",
  HandR: "ForearmR",
  ThighL: "Hips",
  ShinL: "ThighL",
  FootL: "ShinL",
  ThighR: "Hips",
  ShinR: "ThighR",
  FootR: "ShinR",
};
const names = Object.keys(J);
const bones = names.map((n) => Object.assign(new THREE.Bone(), { name: n }));
const byName = Object.fromEntries(bones.map((b) => [b.name, b]));
for (const b of bones) {
  const p = PARENT[b.name];
  const [x, y, z] = J[b.name];
  if (p) {
    const [px, py, pz] = J[p];
    b.position.set(x - px, y - py, z - pz);
    byName[p].add(b);
  } else b.position.set(x, y, z);
}

/* ---------- Mesh parts, each rigidly bound to one bone ---------- */
const parts = { Coat: [], Skin: [], Trousers: [], Boots: [] };
function part(material, bone, geometry, [x, y, z], rot = null) {
  const g = geometry.toNonIndexed();
  if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  g.translate(x, y, z);
  const n = g.attributes.position.count;
  const idx = names.indexOf(bone);
  g.setAttribute(
    "skinIndex",
    new THREE.Uint16BufferAttribute(
      new Array(n * 4).fill(0).map((_, i) => (i % 4 === 0 ? idx : 0)),
      4,
    ),
  );
  g.setAttribute(
    "skinWeight",
    new THREE.Float32BufferAttribute(
      new Array(n * 4).fill(0).map((_, i) => (i % 4 === 0 ? 1 : 0)),
      4,
    ),
  );
  g.deleteAttribute("uv");
  parts[material].push(g);
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);

// Long winter coat: the main identification colour, so it is chunky.
part("Coat", "Chest", box(0.46, 0.3, 0.28), [0, 1.33, 0]);
part("Coat", "Spine", box(0.44, 0.22, 0.27), [0, 1.08, 0]);
part("Coat", "Hips", cyl(0.23, 0.27, 0.3, 10), [0, 0.86, 0]);
part("Coat", "Neck", cyl(0.07, 0.09, 0.08, 8), [0, 1.49, 0]);
for (const s of ["L", "R"]) {
  const sx = s === "L" ? -1 : 1;
  part("Coat", `Arm${s}`, cyl(0.07, 0.065, 0.3), [sx * 0.25, 1.28, 0]);
  part("Coat", `Forearm${s}`, cyl(0.062, 0.055, 0.27), [sx * 0.25, 1.0, 0]);
  part("Skin", `Hand${s}`, box(0.07, 0.1, 0.09), [sx * 0.25, 0.82, 0]);
  part("Trousers", `Thigh${s}`, cyl(0.085, 0.07, 0.42), [sx * 0.1, 0.69, 0]);
  part("Trousers", `Shin${s}`, cyl(0.065, 0.055, 0.4), [sx * 0.1, 0.29, 0]);
  part("Boots", `Foot${s}`, box(0.11, 0.09, 0.24), [sx * 0.1, 0.045, -0.04]);
}
part("Skin", "Head", new THREE.SphereGeometry(0.115, 12, 9), [0, 1.62, 0]);
part("Skin", "Head", box(0.04, 0.05, 0.04), [0, 1.6, -0.12]); // nose: shows facing

const materialOrder = ["Coat", "Skin", "Trousers", "Boots"];
const merged = mergeGeometries(
  materialOrder.map((m) => mergeGeometries(parts[m], false)),
  true,
);
merged.computeVertexNormals();
const colors = { Coat: 0x808080, Skin: 0xe3c3a8, Trousers: 0x2b2e33, Boots: 0x1c1a18 };
const materials = materialOrder.map(
  (m) =>
    new THREE.MeshStandardMaterial({
      name: m,
      color: colors[m],
      roughness: 1,
      metalness: 0,
      flatShading: true,
    }),
);
const mesh = new THREE.SkinnedMesh(merged, materials);
mesh.name = "Civilian";
const root = new THREE.Group();
root.name = "CivilianRig";
root.add(byName.Hips);
root.add(mesh);
const skeleton = new THREE.Skeleton(bones);
root.updateMatrixWorld(true);
mesh.bind(skeleton);

/* ---------- Clips (one gait cycle each), sampled from simple curves ---------- */
const STEPS = 16;
function clip(name, duration, poseAt) {
  const times = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * duration);
  const samples = times.map((t) => poseAt((t / duration) * Math.PI * 2));
  const tracks = [];
  for (const bone of Object.keys(samples[0])) {
    const values = [];
    for (const s of samples) {
      const [x, y, z] = s[bone];
      values.push(...new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)).toArray());
    }
    tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values));
  }
  return new THREE.AnimationClip(name, duration, tracks);
}
// +X rotation swings a limb's far end forward (-Z) in this rig.
const gait = (legA, kneeA, armA, elbow, lean) => (p) => ({
  Hips: [0, 0.08 * Math.sin(p), 0],
  Spine: [-lean, -0.1 * Math.sin(p), 0],
  Chest: [0, -0.06 * Math.sin(p), 0],
  Head: [lean * 0.6, 0.06 * Math.sin(p), 0],
  ThighL: [legA * Math.sin(p), 0, 0],
  ShinL: [-kneeA * Math.max(0, -Math.cos(p)), 0, 0],
  ThighR: [-legA * Math.sin(p), 0, 0],
  ShinR: [-kneeA * Math.max(0, Math.cos(p)), 0, 0],
  ArmL: [-armA * Math.sin(p), 0, -0.06],
  ForearmL: [elbow, 0, 0],
  ArmR: [armA * Math.sin(p), 0, 0.06],
  ForearmR: [elbow, 0, 0],
});
const walk = clip("Walk", 1, gait(0.42, 0.7, 0.32, 0.25, 0.04));
const run = clip("Run", 1, gait(0.75, 1.3, 0.7, 1.1, 0.22));
const idle = clip("Idle", 3, (p) => ({
  Hips: [0, 0, 0],
  Spine: [0.015 * Math.sin(p), 0, 0],
  Chest: [0.02 * Math.sin(p), 0, 0],
  Head: [0.03 * Math.sin(p + 1), 0.25 * Math.sin(p * 0.5), 0],
  ArmL: [0.03 * Math.sin(p), 0, -0.07],
  ArmR: [-0.03 * Math.sin(p), 0, 0.07],
  ForearmL: [0.15, 0, 0],
  ForearmR: [0.15, 0, 0],
}));

const out = resolve(dirname(fileURLToPath(import.meta.url)), "../public/models/civilian.glb");
new GLTFExporter().parse(
  root,
  (glb) => {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(glb));
    console.log(
      `wrote ${out} (${(glb.byteLength / 1024).toFixed(1)} KiB, ${merged.attributes.position.count / 3} triangles)`,
    );
  },
  (err) => {
    console.error(err);
    process.exit(1);
  },
  { binary: true, animations: [idle, walk, run] },
);

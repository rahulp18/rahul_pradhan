/**
 * Builds the single guide model from the Mixamo downloads.
 *
 * Mixamo only exports FBX, and only one animation per file, so the guide's clips arrive as a
 * character file plus one file per clip. This converts each to glTF, then merges every clip onto
 * the character's skeleton so the site loads one model with one request.
 *
 * The merge works because every file is exported against the same Mixamo rig: the clip documents
 * carry their own copy of the skeleton, so each animation channel is re-pointed, by bone name, at
 * the character's node before the duplicate copy is dropped.
 *
 *   node scripts/build-guide-model.mjs [--src assets/models] [--out assets/models/source/guide.glb]
 *
 * Then compress with `pnpm run models:optimize`.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { dedup, mergeDocuments, prune, unpartition } from "@gltf-transform/functions";

/** Logical clip -> source file stem. Order is the order they end up in the model. */
const CLIPS = [
  // The resting pose is the idle-variant download ("Look Around"), by the owner's choice, instead
  // of a separate Breathing Idle. There is deliberately no `fidget` entry: `CLIP_MAP.fidget` in
  // model.ts points at the same clip, and `canGesture()` reports false when a clip resolves to the
  // idle clip, so the brain stops scheduling an idle break that would replay the idle itself.
  ["idle", "guide-fidget"],
  ["walk", "guide-walk"],
  ["run", "guide-run"],
  ["wave", "guide-wave"],
  ["point", "guide-point"],
  ["talk", "guide-talk"],
];
const CHARACTER = "guide-character";
/** Clips the guide cannot work without (see `src/three/robot/clips.ts`). */
const REQUIRED = new Set(["idle", "walk"]);
/** Clips that travel, and so must not carry root motion. */
const LOCOMOTION = new Set(["walk", "run"]);

const FBX2GLTF = resolve(
  "node_modules/fbx2gltf/bin",
  process.platform === "win32" ? "Windows_NT/FBX2glTF.exe" : `${process.platform === "darwin" ? "Darwin" : "Linux"}/FBX2glTF`,
);

/**
 * Pins a clip's hips to their first horizontal position, keeping the vertical bob — which is
 * exactly what Mixamo's "In Place" checkbox does.
 *
 * That checkbox is easy to miss, and a locomotion clip that keeps its root motion fights
 * `src/three/robot/use-robot-mover.ts`, which drives the world position itself from the planned
 * path: the guide would run away from its own path and reach the station ahead of the camera.
 *
 * Returns the horizontal distance removed. Over the clip's duration that is the clip's native
 * locomotion speed, which `CLIP_NATIVE_SPEED` in `model.ts` needs to keep the feet from sliding.
 */
function flattenRootMotion(anim, hipsName) {
  for (const ch of anim.listChannels()) {
    const node = ch.getTargetNode();
    if (!node || node.getName() !== hipsName || ch.getTargetPath() !== "translation") continue;
    const out = ch.getSampler()?.getOutput();
    if (!out) continue;
    const a = Array.from(out.getArray());
    const [x0, , z0] = a;
    let moved = 0;
    for (let i = 0; i * 3 + 2 < a.length; i++) {
      moved = Math.max(moved, Math.hypot(a[i * 3] - x0, a[i * 3 + 2] - z0));
      a[i * 3] = x0;
      a[i * 3 + 2] = z0;
    }
    out.setArray(new Float32Array(a));
    return moved;
  }
  return 0;
}

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

const srcDir = resolve(arg("src", "assets/models"));
const outPath = resolve(arg("out", "assets/models/source/guide.glb"));

function toGltf(stem, workDir) {
  const fbx = join(srcDir, `${stem}.fbx`);
  if (!existsSync(fbx)) return null;
  const out = join(workDir, stem);
  execFileSync(FBX2GLTF, ["--input", fbx, "--output", out, "--binary", "--anim-framerate", "bake30"], {
    stdio: "pipe",
  });
  // The FBX SDK unpacks embedded textures into a sibling `.fbm` directory and leaves it behind.
  rmSync(fbx.replace(/\.fbx$/i, ".fbm"), { recursive: true, force: true });
  return `${out}.glb`;
}

async function main() {
  if (!existsSync(FBX2GLTF)) throw new Error(`FBX2glTF binary not found at ${FBX2GLTF}. Run: pnpm add -D fbx2gltf`);

  const work = mkdtempSync(join(tmpdir(), "guide-model-"));
  const io = new NodeIO();
  try {
    const charGlb = toGltf(CHARACTER, work);
    if (!charGlb) throw new Error(`Missing ${join(srcDir, `${CHARACTER}.fbx`)}`);

    const doc = await io.read(charGlb);
    const root = doc.getRoot();

    // Bone lookup for re-pointing the merged channels. Mixamo bone names are unique per rig.
    const bones = new Map();
    for (const node of root.listNodes()) {
      const name = node.getName();
      if (name && !bones.has(name)) bones.set(name, node);
    }
    const hipsName = [...bones.keys()].find((n) => /hips$/i.test(n)) ?? "";

    // The character file ships a zero-length T-pose take; the real clips replace it.
    for (const anim of root.listAnimations()) anim.dispose();

    const built = [];
    const missing = [];
    for (const [logical, stem] of CLIPS) {
      const glb = toGltf(stem, work);
      if (!glb) {
        missing.push(logical);
        continue;
      }
      const srcDoc = await io.read(glb);
      const srcAnim = srcDoc.getRoot().listAnimations()[0];
      if (!srcAnim) {
        missing.push(logical);
        continue;
      }
      const srcScenes = srcDoc.getRoot().listScenes();
      const srcNodes = srcDoc.getRoot().listNodes();
      const map = mergeDocuments(doc, srcDoc);

      const anim = map.get(srcAnim);
      let rebound = 0;
      let orphaned = 0;
      for (const channel of anim.listChannels()) {
        const target = channel.getTargetNode();
        const bone = target && bones.get(target.getName());
        if (bone) {
          channel.setTargetNode(bone);
          rebound += 1;
        } else {
          // A channel with no matching bone would keep the whole duplicate rig alive.
          channel.dispose();
          orphaned += 1;
        }
      }
      anim.setName(logical);
      const travelled = LOCOMOTION.has(logical) ? flattenRootMotion(anim, hipsName) : 0;

      // Drop the clip file's own copy of the rig (and its mesh, when it was exported with skin).
      // Every node is disposed explicitly: detaching the scene alone leaves the bones behind as
      // orphans that `prune()` keeps, and three binds animation channels by node NAME, so a
      // second `mixamorig:Hips` in the tree is enough to send a clip to the wrong skeleton.
      // Safe at this point only because every channel above now targets a character bone.
      for (const scene of srcScenes) map.get(scene)?.dispose();
      for (const node of srcNodes) map.get(node)?.dispose();

      const seconds = anim
        .listSamplers()
        .reduce((max, s) => Math.max(max, s.getInput()?.getMax([0])[0] ?? 0), 0);
      built.push({ logical, rebound, orphaned, seconds, travelled });
    }

    // Merging brings each source file's buffer along; a GLB may only have one.
    await doc.transform(prune(), dedup(), unpartition());

    mkdirSync(dirname(outPath), { recursive: true });
    await io.write(outPath, doc);

    const names = root.listAnimations().map((a) => a.getName());
    console.log(`\nMerged ${names.length} clip(s) into ${basename(outPath)}`);
    for (const c of built) {
      const native = c.travelled && c.seconds ? ` | root motion stripped, native speed ${(c.travelled / c.seconds).toFixed(2)} m/s @scale 1` : "";
      console.log(
        `  ${c.logical.padEnd(7)} ${c.seconds.toFixed(2)}s  ${c.rebound} channels bound` +
          (c.orphaned ? `, ${c.orphaned} dropped (no matching bone)` : "") + native,
      );
    }
    console.log(`  meshes=${root.listMeshes().length} skins=${root.listSkins().length} textures=${root.listTextures().length}`);

    const blocking = missing.filter((m) => REQUIRED.has(m));
    if (missing.length) {
      console.log(`\nMissing: ${missing.join(", ")}`);
      if (blocking.length) {
        console.log(`  ${blocking.join(", ")} is required - the guide falls back to the primitive stand-in without it.`);
        process.exitCode = 1;
      }
    }
    console.log(`\nWrote ${outPath}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error.message ?? error);
  process.exit(1);
});

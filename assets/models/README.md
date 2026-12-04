# Guide model

**In use: `guide.glb`** — the Mixamo "Y Bot" humanoid android. Built by `pnpm run models:guide` from the
per-clip FBX downloads, then `pnpm run models:optimize`. Full detail, including the measured
constants and the download list, is in [source/MIXAMO.md](source/MIXAMO.md).

- 55 nodes / 52 joints, 2 skinned meshes (Alpha_Surface + Alpha_Joints), untextured:
  the android takes its look from the environment map rather than from baked maps.
- Stands 1.805 m; `ROBOT_SCALE = 0.99` gives a ~1.79 m guide.
- Clips: `idle` (2.00s, loops with a 0.4 deg seam), `walk` (1.00s), `run` (0.70s), `wave` (4.73s),
  `point` (2.77s), `talk` (10.27s). `fidget` maps to `idle` by design.
- Measured foot speed: walk 1.91 m/s, run 5.41 m/s at `ROBOT_SCALE`
  (timeScale 0.73 and 0.85 at the project's walk/run speeds, so neither gait is clamped).
- Served: `public/models/guide.glb` (506,680 bytes, Meshopt).

---

# Robot model (superseded)

Kept for reference and as a revert path; no longer referenced by `src/`.


- **Model:** RobotExpressive
- **Author:** Tomás Laulhé (Quaternius), modified by Don McCurdy
- **License:** CC0 1.0 (public domain): https://creativecommons.org/publicdomain/zero/1.0/
- **Source:** https://github.com/mrdoob/three.js/blob/r187/examples/models/gltf/RobotExpressive/RobotExpressive.glb (pinned tag `r187`, matching the installed `three` 0.187)
- **Downloaded:** 2026-12-03 (463,988 bytes, FBX2glTF output, no extensions, no textures)
- **Source file:** `assets/models/source/robot.glb` (committed so the build is reproducible; `assets/` is not served)
- **Served file:** `public/models/robot.glb` (Meshopt + quantization, 183,360 bytes). Regenerate with `pnpm run models:optimize`. When it changes, update the `?v=` in `src/three/robot/model.ts`.

## Inspect summary (source)
- 74 nodes, 2 skins (43 joints each: only the two Hand meshes are skinned; the other 12 meshes are rigid parts parented to bones), 14 meshes, ~7.2k vertices, 3 untextured materials (Grey, Main, Black).
- Armature node scale is 100; the standing robot is ~4.8 model units tall. `ROBOT_SCALE = 0.38` gives ~1.8 m.
- **Clips (name, duration):** Dance 3.33s, Death 0.96, Idle 3.33, Jump 0.71, No 1.67, Punch 0.83, Running 0.96, Sitting 0.42, Standing 0.42, ThumbsUp 1.58, Walking 0.96, WalkJump 0.83, Wave 1.83, Yes 1.67.
- **Bones used:** `Head`, `Neck` (three's GLTFLoader strips dots, so `Foot.L` is `FootL` at runtime). There is no "point" clip: `ThumbsUp` is the gesture.
- **Measured foot speed (stance phase, at ROBOT_SCALE 0.38):** Walking ~1.15 m/s, Running ~2.3 m/s at timeScale 1.

## Optimize command
`gltf-transform optimize assets/models/source/robot.glb public/models/robot.glb --compress meshopt --simplify false --texture-compress webp`

Output: `EXT_meshopt_compression` + `KHR_mesh_quantization`, no Draco, no KTX2. All 14 clips, `Head` and `Neck` survive; world-space bounds are identical to the source.

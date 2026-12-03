# Robot model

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

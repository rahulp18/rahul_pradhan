# Guide model: what to download from Mixamo

The 3D guide currently uses three.js's **RobotExpressive** (CC0) — a mascot built from separate
rigid meshes, which cannot be made to read as a human-like assistant. This is the download list for
its replacement. Everything here is free with an Adobe account and royalty-free for commercial use.

Put every file in this folder (`assets/models/source/`). Nothing in `public/` or `src/` changes
until the files are here — the current robot keeps working in the meantime.

## 1. The character

On <https://www.mixamo.com> → **Characters**, pick one. Closest to "futuristic human assistant":

| Character | Why |
| --- | --- |
| **Y Bot** (recommended) | Clean androgynous android mannequin, no face, neutral grey. Human proportions, premium silhouette, takes material styling well. |
| **X Bot** | Same rig, slightly bulkier. |
| Any sci-fi humanoid | Fine, as long as it is humanoid — check the hands and neck read naturally. |

Download with:

- **Format:** `FBX Binary (.fbx)`
- **Pose:** `T-pose`
- **Save as:** `guide-character.fbx`

## 2. The animation clips

Pick the **same character** first, then search each animation and download it against that
character — the skeletons must match or the clips will not bind.

For every clip: **Format** `FBX Binary (.fbx)`, **Skin** `Without Skin`, **FPS** `30`,
**Keyframe Reduction** `none`.

| Save as | Search Mixamo for | In Place | Notes |
| --- | --- | --- | --- |
| `guide-idle.fbx` | `Breathing Idle` | — | The resting pose; everything crossfades back to it. |
| `guide-walk.fbx` | `Walking` | **tick it** | |
| `guide-run.fbx` | `Running` | **tick it** | |
| `guide-wave.fbx` | `Waving` | — | The greeting. Plays once. |
| `guide-point.fbx` | `Pointing` (or `Presenting`) | — | Played on arrival at a station. Plays once. |
| `guide-talk.fbx` | `Talking` | — | Loops while the guide narrates. |
| `guide-fidget.fbx` | `Look Around` (or `Happy Idle`) | — | Occasional idle break. Plays once. |

> **`In Place` matters for Walking and Running.** The mover in `src/three/robot/use-robot-mover.ts`
> computes the world position itself from a planned path. A clip with root motion would fight it
> and the guide would drift off the walk track.

## Status (2026-12-04)

The pipeline is built and shipping: `pnpm run models:guide` converts every FBX and merges the clips
onto one skeleton, then `pnpm run models:optimize` compresses it into `public/models/guide.glb`.
All six clips are in (the resting pose is the `fidget` download, by the owner's choice, so there is
no separate `guide-idle.fbx`).

The character is **Y Bot**. It replaced a first download of *Lola*, a stylised character in a
costume that read as a game avatar rather than a guide. Only `guide-character.fbx` was swapped:
every Mixamo character shares the `mixamorig` skeleton, so the six clips bound to the new body
with all 53 channels intact and were not re-downloaded.

The build script reports any animation channel it has to drop for want of a matching bone, so a
rig mismatch shows up in its output rather than silently as a limb that never moves.

Two things you no longer need to worry about:

- **`In Place` is handled automatically.** `guide-walk.fbx` and `guide-run.fbx` came with root
  motion (hips travelling 1.93 m and 3.82 m), which would have fought the mover. The build script
  now pins the hips' horizontal translation itself, so the checkbox no longer matters.
- **Downloading "with skin" is fine.** `fidget`, `point` and `talk` arrived with the mesh attached;
  the script keeps only their animation and discards the duplicate body and rig.

Measured from the files, for `model.ts` once idle arrives:

| Constant | Value | How it was measured |
| --- | --- | --- |
| Character | `Y Bot` | 2 skinned meshes, untextured; lit by the environment map |
| `ROBOT_SCALE` | `0.99` | Model stands 1.805 m; 0.99 gives a 1.79 m guide |
| `ROBOT_HEAD_BONE` | `mixamorigHead` | `mixamorig:Head` — three's GLTFLoader strips the colon |
| `ROBOT_NECK_BONE` | `mixamorigNeck` | `mixamorig:Neck` |
| `CLIP_NATIVE_SPEED.walk` | `1.91` m/s | Hips travel 1.93 m/s at scale 1, × 0.99 |
| `CLIP_NATIVE_SPEED.run` | `5.41` m/s | Hips travel 5.46 m/s at scale 1, × 0.99 |
| Shipped size | ~507 KB | Meshopt, vs 183 KB for the old mascot |

## 3. Then tell me

With the seventh file here I will:

1. Convert FBX → glTF and merge the clips onto the one skeleton.
2. Re-measure `CLIP_NATIVE_SPEED` from the foot bone so the walk and run do not foot-slide at the
   project's 1.4 m/s walk speed.
3. Update `src/three/robot/model.ts` — `ROBOT_MODEL_URL`, `ROBOT_SCALE` (Mixamo exports at 100×,
   so this drops from 0.38 to about 0.01), `ROBOT_HEAD_BONE`/`ROBOT_NECK_BONE` (`mixamorigHead` /
   `mixamorigNeck`) and `CLIP_MAP`.
4. Run `pnpm run models:optimize` to compress into `public/models/`.
5. Record the licence in `public/models/CREDITS.txt`.

The guide state machine, mover, head-look, speech anchor and camera rig are all driven through
`model.ts` and `clips.ts`, so none of them need to change.

## Licence note

Mixamo characters and animations are royalty-free for commercial use by the account holder.
Keep these source `.fbx` files out of any public redistribution — only the converted,
project-specific `public/models/*.glb` ships.

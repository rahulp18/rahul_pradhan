# Episode P9: Robot Tour Guide (2026-12-04)

**Status:** Complete, committed `47ebf1b` ("feat: phase 9 robot tour guide"). Owner confirmed the P9 browser checks are done. Note: no episodic files exist for P6-P8 (their facts went to semantic/procedural; see index for commits).

**Built** (spec: `prompt/phase-9.md`)
- RobotExpressive GLB (CC0) optimized 464 KB -> 183 KB (`pnpm run models:optimize`), animated guide with walk/run/wave/point/fidget clips.
- Pure guide state machine in the zustand store, shared walk plan so robot and camera arrive together, trapezoid mover, head look, speech bubble with typed text, own screen-space anchor.
- Ready gate `sceneRendered && robotReady`; failure/timeout falls back to the landing.

**Key decisions** (in semantic)
- Guide architecture and robot asset decisions; `CAMERA_DISTANCE` 6.2 -> 8.6 accepted by owner.
- Owner decided to SHORTEN walk/camera durations (clamp 1.4-5.5 s now; spec 3.2/3.4 s).

**Problems and solutions** (in procedural)
- React-compiler lint forbids mutating hook args in `useFrame`: moved to `three-ops.ts`.
- Head look spun without a mixer: restore base rotation in fallback.
- `useGLTF.preload` rejection caused unhandled promise: replaced with fetch warm.
- Bubble a11y: persistent live region, Continue button kept mounted.

**Verification**
- CDP-driven headless Chrome (swiftshader): keys, screenshots, DOM, failed-GLB and reduced-motion cases; scene ready in ~2.4-4 s software GL.
- Owner browser checks confirmed done.

**Left over / next**
- Early Phase 10: implement the shortened walk/camera durations (working todo).
- Phase 10 prompt at `prompt/phase-10.md`; not started, awaiting owner plan go-ahead.
- P5 browser checks still not confirmed (working todo).
- Dev Strict Mode with `primitive` (not clone) robot untested.

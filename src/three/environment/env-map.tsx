"use client";

import { useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BackSide,
  BoxGeometry,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  PlaneGeometry,
  Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import { useLiveTheme } from "../use-scene-theme";
import { COVE_HEIGHT, GLASS_RADIUS, OCULUS_RADIUS } from "../mansion/layout";

/**
 * The mansion's reflections.
 *
 * Every surface in here is a `MeshStandardMaterial` written as polished stone, brushed metal or
 * glass — the floor at `metalness: 0.45`, the facade fins at `0.88`. Metalness is *entirely*
 * reflection: with no environment map a metallic surface has nothing to mirror and renders close
 * to black, which is why the interior read as flat grey however the lights were tuned.
 *
 * Rather than download an HDRI (the sky dome deliberately avoids that), the environment is
 * rendered from a small stand-in of the room itself: a dark box lit by the three sources that
 * actually exist in the mansion — the sky through the oculus overhead, the cove light washing the
 * gallery, and the floor bouncing underneath. It is tinted from the live theme, so the glass turns
 * warm at dawn and electric at night along with everything else.
 *
 * Ownership follows `mansion/room-materials.ts`: the rig and its generator live outside React,
 * because `useFrame` writes to them every frame and the React Compiler rules forbid mutating a
 * memoised value after render. The renderer and scene come from the frame callback's own state
 * for the same reason — reading them during render and then writing to them is what the rule
 * exists to stop (`environment/lights.tsx` does the same with `gl.toneMappingExposure`).
 */

/** How far the live theme must drift before the reflections are worth re-rendering. */
const REBUILD_THRESHOLD = 0.04;
/** Minimum seconds between two regenerations while the theme is still moving. */
const REBUILD_INTERVAL = 0.25;
/** Blur applied while prefiltering. A little goes a long way on a box this simple. */
const PMREM_BLUR = 0.04;
/**
 * How strongly the environment contributes. Full strength lifts the whole interior toward the sky
 * colour and loses the deep navy the mansion is built around; this adds the sheen without the wash.
 */
const ENV_INTENSITY = 0.32;

type EnvRig = {
  scene: Scene;
  /** Box faces, in three's order: +x, -x, +y, -y, +z, -z. */
  faces: MeshBasicMaterial[];
  oculus: MeshBasicMaterial;
  cove: MeshBasicMaterial;
  dispose: () => void;
};

function createEnvRig(): EnvRig {
  const scene = new Scene();
  const faces = Array.from({ length: 6 }, () => new MeshBasicMaterial({ side: BackSide }));

  // The room stand-in, roughly the mansion's proportions, so the horizon in every reflection sits
  // where the real cove light does rather than halfway up the wall.
  const shellGeometry = new BoxGeometry(GLASS_RADIUS * 2, COVE_HEIGHT * 2, GLASS_RADIUS * 2);
  scene.add(new Mesh(shellGeometry, faces));

  // Bright panel overhead standing in for the open oculus: the strongest highlight in the room.
  const oculus = new MeshBasicMaterial({ side: BackSide });
  const oculusGeometry = new PlaneGeometry(OCULUS_RADIUS * 2.4, OCULUS_RADIUS * 2.4);
  const oculusMesh = new Mesh(oculusGeometry, oculus);
  oculusMesh.position.y = COVE_HEIGHT - 0.05;
  oculusMesh.rotation.x = Math.PI / 2;
  scene.add(oculusMesh);

  // Emissive bands at cove height: what gives the glass and the polished floor their long streak.
  const cove = new MeshBasicMaterial({ side: BackSide });
  const coveGeometry = new PlaneGeometry(GLASS_RADIUS * 2, 0.9);
  const inset = GLASS_RADIUS - 0.1;
  const y = COVE_HEIGHT * 0.45;
  for (let i = 0; i < 4; i++) {
    const band = new Mesh(coveGeometry, cove);
    band.position.set(i === 0 ? inset : i === 2 ? -inset : 0, y, i === 1 ? inset : i === 3 ? -inset : 0);
    band.lookAt(0, y, 0);
    scene.add(band);
  }

  return {
    scene,
    faces,
    oculus,
    cove,
    dispose: () => {
      shellGeometry.dispose();
      oculusGeometry.dispose();
      coveGeometry.dispose();
      for (const m of faces) m.dispose();
      oculus.dispose();
      cove.dispose();
    },
  };
}

let rig: EnvRig | null = null;
let pmrem: PMREMGenerator | null = null;
let generated: Texture | null = null;
/** The scene the texture is currently attached to, so teardown can detach it. */
let attached: Scene | null = null;
const builtFrom = { top: new Color(), ground: new Color(), sun: new Color(), stars: -1 };
let sinceRebuild = Infinity;
const scratch = new Color();

function generatorFor(gl: WebGLRenderer): PMREMGenerator {
  if (!pmrem) {
    pmrem = new PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
  }
  return pmrem;
}

/** Full teardown. The canvas unmounting is a genuine teardown; a Strict Mode remount is not. */
export function disposeEnvironmentMap(): void {
  if (attached) attached.environment = null;
  attached = null;
  generated?.dispose();
  generated = null;
  pmrem?.dispose();
  pmrem = null;
  rig?.dispose();
  rig = null;
  sinceRebuild = Infinity;
  builtFrom.stars = -1;
}

export function EnvironmentMap() {
  const live = useLiveTheme();

  useEffect(() => disposeEnvironmentMap, []);

  useFrame(({ gl, scene }, delta) => {
    sinceRebuild += delta;
    const drift =
      distance(builtFrom.top, live.skyTop) +
      distance(builtFrom.ground, live.groundColor) +
      distance(builtFrom.sun, live.sunColor) +
      Math.abs(builtFrom.stars - live.starsOpacity);
    if (drift < REBUILD_THRESHOLD || sinceRebuild < REBUILD_INTERVAL) return;

    rig ??= createEnvRig();
    const deep = scratch.copy(live.groundColor).multiplyScalar(0.25);
    // Walls take the dark interior tone. The soffit goes darker still and the floor keeps more of
    // the ground colour, because in the real room it is the surface lit directly by the oculus.
    for (const face of rig.faces) face.color.copy(deep);
    rig.faces[2]!.color.copy(deep).multiplyScalar(0.35);
    rig.faces[3]!.color.copy(live.groundColor).multiplyScalar(0.4);
    rig.oculus.color.copy(live.skyTop).lerp(live.sunColor, 0.35).multiplyScalar(0.75);
    rig.cove
      .color.copy(live.sunColor)
      .lerp(live.skyTop, 0.4)
      .multiplyScalar(0.6 + live.starsOpacity * 0.9);

    const next = generatorFor(gl).fromScene(rig.scene, PMREM_BLUR).texture;
    const previous = generated;
    generated = next;
    scene.environment = next;
    scene.environmentIntensity = ENV_INTENSITY;
    attached = scene;
    previous?.dispose();

    builtFrom.top.copy(live.skyTop);
    builtFrom.ground.copy(live.groundColor);
    builtFrom.sun.copy(live.sunColor);
    builtFrom.stars = live.starsOpacity;
    sinceRebuild = 0;
  });

  return null;
}

function distance(a: Color, b: Color): number {
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}

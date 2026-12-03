import { LoopOnce, LoopRepeat, type AnimationAction, type Object3D } from "three";

/**
 * Imperative three.js mutations, kept out of hooks/components on purpose: they run from frame loops and
 * event handlers, and the React compiler lint can't tell that these objects are mutable by design.
 */

export function setVisible(o: Object3D, visible: boolean): void {
  o.visible = visible;
}

export function placeOnGround(o: Object3D, x: number, z: number, yaw: number): void {
  o.position.set(x, 0, z);
  o.rotation.y = yaw;
}

export function startAction(
  next: AnimationAction,
  previous: AnimationAction | null,
  opts: { loop: boolean; fade: number; timeScale: number },
): void {
  next.reset();
  next.enabled = true;
  next.setEffectiveWeight(1);
  next.setEffectiveTimeScale(opts.timeScale);
  if (opts.loop) {
    next.setLoop(LoopRepeat, Infinity);
    next.clampWhenFinished = false;
  } else {
    next.setLoop(LoopOnce, 1);
    next.clampWhenFinished = true;
  }
  next.fadeIn(opts.fade).play();
  if (previous && previous !== next) previous.fadeOut(opts.fade);
}

export function setActionTimeScale(action: AnimationAction, value: number): void {
  action.timeScale = value;
}

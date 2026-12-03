/**
 * The robot's current ground position and yaw. Written every frame by the mover and read by the store when it
 * plans a walk from wherever the robot currently is (module singleton: client-only, one robot).
 */
export const robotPose = { x: 0, z: 0, yaw: 0 };

export function resetRobotPose(): void {
  robotPose.x = 0;
  robotPose.z = 0;
  robotPose.yaw = 0;
}

/** DOM element of the speech bubble (owned by the bubble component), positioned from inside the canvas. */
export const speechBubbleAnchor: { el: HTMLElement | null; width: number; height: number } = {
  el: null,
  width: 300,
  height: 120,
};

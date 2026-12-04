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

/**
 * On-screen rect (CSS px) of the station panel, written by the panel component and read by the speech anchor to
 * keep the bubble clear of it. `visible` is false when no panel is shown. `dock` says how it is placed.
 */
export const panelObstacle: {
  visible: boolean;
  dock: "right" | "bottom";
  left: number;
  top: number;
} = { visible: false, dock: "right", left: 0, top: 0 };

"use client";

import { selectAvailable, useTourStore } from "@/store/tour-store";
import { Alcove } from "./alcove";
import { ROOM_LIST } from "./layout";
import { Shell } from "./shell";

/**
 * The futuristic mansion: a curved gallery of six alcove rooms wrapped around a central atrium,
 * with a glass facade across the open front.
 *
 * The plan is deliberately concentric. The robot's walk track (`robot/path.ts`) is the ring
 * corridor, and every wall sits at or beyond the alcove threshold outside it, so the existing
 * path planner is wall-safe without a pathfinding pass.
 */
export function Mansion() {
  const available = useTourStore(selectAvailable);
  return (
    <group name="mansion">
      <Shell />
      {ROOM_LIST.map((room) => (
        <Alcove key={room.id} room={room} available={available[room.id]} />
      ))}
    </group>
  );
}

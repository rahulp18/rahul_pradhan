"use client";

import { selectAvailable, STATION_ORDER, useTourStore } from "@/store/tour-store";
import { STATIONS } from "../stations";
import { Station } from "./station";

export function Stations() {
  const available = useTourStore(selectAvailable);
  return (
    <>
      {STATION_ORDER.map((id) => (
        <Station key={id} def={STATIONS[id]} available={available[id]} />
      ))}
    </>
  );
}

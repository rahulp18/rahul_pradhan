import type { StationAvailability, StationId } from "@/store/tour-logic";

/** The small serializable subset the 3D side receives from the server page. */
export type TourData = {
  fullName: string;
  headline: string;
  guide: { station: StationId; title: string; lines: string[] }[];
  available: StationAvailability;
};

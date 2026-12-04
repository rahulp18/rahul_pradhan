import type { PublicPortfolio } from "@/db/public-types";
import type { StationAvailability } from "@/store/tour-logic";

/** Which stations have content. Single source of truth for `page.tsx` (TourData) and `buildTourPanels`. */
export function stationAvailability(portfolio: PublicPortfolio): StationAvailability {
  return {
    about: true,
    experience: portfolio.experiences.length > 0,
    education: portfolio.education.length > 0,
    projects: portfolio.projects.length > 0,
    skills: portfolio.skillsByCategory.some((g) => g.skills.length > 0),
    contact: true,
  };
}

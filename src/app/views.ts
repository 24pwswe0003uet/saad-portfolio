/** All navigable views in the application */
export type ViewId = "landing" | "world" | "classic";

/** Station identifiers matching content schema */
export type StationId = "about" | "skills" | "projects" | "contact" | "education" | "experience";

export const STATIONS: { id: StationId; number: string; label: string }[] = [
  { id: "about", number: "01", label: "ABOUT" },
  { id: "skills", number: "02", label: "SKILLS" },
  { id: "projects", number: "03", label: "PROJECTS" },
  { id: "contact", number: "04", label: "CONTACT" },
  { id: "education", number: "05", label: "EDUCATION" },
  { id: "experience", number: "06", label: "AWARDS" },
];

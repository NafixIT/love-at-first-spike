// Shared option lists for the portal (positions, experience levels, formats).

export const POSITIONS = [
  { id: "setter", label: "Setter", short: "S" },
  { id: "outside", label: "Outside Hitter", short: "OH" },
  { id: "opposite", label: "Opposite Hitter", short: "OPP" },
  { id: "middle", label: "Middle Blocker", short: "MB" },
  { id: "libero", label: "Libero", short: "L" },
  { id: "ds", label: "Defensive Specialist", short: "DS" },
];

export const EXPERIENCE = [
  { id: "beginner", label: "Beginner / Pickup Only", short: "Beginner" },
  { id: "club", label: "Local Club / College", short: "Club / College" },
  { id: "regional", label: "Regional / Competitive", short: "Regional" },
  { id: "semipro", label: "Semi-Pro", short: "Semi-Pro" },
];

export const FORMATS = ["Round Robin", "Knockout", "Pool Play"];
export const TEAM_SIZES = ["6v6", "4v4"];
export const BEST_OF = [1, 3, 5];

export const positionLabel = (id) => POSITIONS.find((p) => p.id === id)?.label ?? id;
export const positionShort = (id) => POSITIONS.find((p) => p.id === id)?.short ?? id;
export const experienceLabel = (id) => EXPERIENCE.find((e) => e.id === id)?.label ?? id;
export const experienceShort = (id) => EXPERIENCE.find((e) => e.id === id)?.short ?? id;

export const HEROES = [
  { id: "a", name: "Maya", voice: "f" },
  { id: "b", name: "Leo", voice: "m" },
  { id: "c", name: "Ines", voice: "f" },
  { id: "d", name: "Theo", voice: "m" },
] as const;
export type HeroId = (typeof HEROES)[number]["id"];

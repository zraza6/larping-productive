export type ChallengeId =
  | "grass" | "nolarp" | "urgent" | "shake" | "pets" | "early" | "notes" | "perfect" | "mirror" | "flow" | "wall";
export const CHALLENGES: Record<ChallengeId, { name: string; text: string; icon: string }> = {
  grass: { name: "Touch grass", text: "Go outside and reset your larp once", icon: "clover" },
  nolarp: { name: "Zero larps", text: "Finish without one fake task", icon: "trophy" },
  urgent: { name: "It can wait", text: "Never let an URGENT win", icon: "bolt-z" },
  shake: { name: "Shake it off", text: "Reset 3 messages that caught you", icon: "ball" },
  pets: { name: "Good human", text: "Pet Biscuit and Pixel", icon: "heart" },
  early: { name: "Early bird", text: "Finish the project before 22:30", icon: "coffee" },
  notes: { name: "Paper trail", text: "Find 3 hidden sticky notes", icon: "note" },
  perfect: { name: "Clean hands", text: "Do a chore without one mistake", icon: "plate" },
  mirror: { name: "Self-reflection", text: "Look in the mirror", icon: "towel" },
  flow: { name: "In the zone", text: "Reach full flow at the desk", icon: "bolt-z" },
  wall: { name: "Not now", text: "Send away 8 messages", icon: "cheese" },
};

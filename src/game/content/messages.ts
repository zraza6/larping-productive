/** Four kinds of interruption. The more serious it pretends to be, the faster it flies. */
export const PINGS = [
  { name: "meme", speed: 72, size: 46, feels: 5, minutes: 4, mash: 1, hold: 1.7, life: 16, color: "#FAF4E6" },
  { name: "chat", speed: 118, size: 58, feels: 9, minutes: 7, mash: 2, hold: 1.9, life: 13, color: "#D8A83F" },
  { name: "alert", speed: 172, size: 66, feels: 13, minutes: 10, mash: 3, hold: 2.1, life: 10, color: "#D9682E" },
  { name: "urgent", speed: 246, size: 100, feels: 22, minutes: 18, mash: 5, hold: 2.6, life: 7, color: "#B3382C" },
] as const;

export const PING_TEXT: string[][] = [
  ["lol look at this", "this is so you", "new meme just dropped", "cat did a thing"],
  ["typing…", "u up?", "quick question", "are you coming or not"],
  ["flash sale ends soon", "next episode in 5", "your streak is ending", "3 people viewed you"],
  ["URGENT (it is not)", "99+ in Group Chat", "CALL ME NOW", "we need to talk"],
];

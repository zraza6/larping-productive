/** Four kinds of interruption. The more serious it pretends to be, the faster it flies. */
export const PINGS = [
  { name: "meme", speed: 74, size: 46, feels: 6, minutes: 4, mash: 1, hold: 1.7, life: 15, color: "#FAF4E6" },
  { name: "chat", speed: 120, size: 58, feels: 10, minutes: 7, mash: 2, hold: 1.9, life: 13, color: "#D8A83F" },
  { name: "alert", speed: 174, size: 66, feels: 14, minutes: 10, mash: 3, hold: 2.1, life: 10, color: "#D9682E" },
  { name: "urgent", speed: 248, size: 100, feels: 22, minutes: 16, mash: 5, hold: 2.6, life: 7, color: "#B3382C" },
] as const;

export const PING_TEXT: string[][] = [
  ["lol look", "so you", "new meme"],
  ["typing…", "u up?", "quick question"],
  ["flash sale!", "next episode", "streak ending!"],
  ["URGENT (it is not)", "99+ messages", "CALL ME NOW"],
];

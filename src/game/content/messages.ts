/** Four kinds of interruption. The more serious it pretends to be, the faster it flies. */
export const PINGS = [
  { name: "meme", speed: 46, size: 42, feels: 6, minutes: 4, mash: 1, hold: 4, life: 14, color: "#FAF4E6" },
  { name: "chat", speed: 66, size: 50, feels: 10, minutes: 7, mash: 2, hold: 4.5, life: 13, color: "#D8A83F" },
  { name: "alert", speed: 92, size: 58, feels: 14, minutes: 10, mash: 3, hold: 5, life: 12, color: "#D9682E" },
  { name: "urgent", speed: 130, size: 82, feels: 22, minutes: 16, mash: 4, hold: 6, life: 10, color: "#B3382C" },
] as const;

export const PING_TEXT: string[][] = [
  ["lol look", "so you", "new meme"],
  ["typing…", "u up?", "quick question"],
  ["flash sale!", "next episode", "streak ending!"],
  ["URGENT (it is not)", "99+ messages", "CALL ME NOW"],
];

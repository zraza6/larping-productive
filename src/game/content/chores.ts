import { up } from "../world";

export type ChoreId =
  | "dishes" | "dinner" | "laundry" | "mail" | "grill" | "plants" | "mirror" | "bike" | "trash" | "mow" | "vacuum" | "dog" | "closet" | "workout";

export type Chore = {
  id: ChoreId;
  name: string;
  /** Where you stand to do it. */
  x: number;
  y: number;
  icon: string;
  /** Which mini-game it is, or "world" for the ones you do by walking around. */
  play: "scrub" | "sort" | "stop" | "cook" | "world";
  /** Said when it is one of tonight's real ones and you did it. */
  done: string;
};

/** Three of these are LEGIT every evening. */
export const CHORES: Chore[] = [
  { id: "dishes", name: "Dishes", x: 1762, y: 832, icon: "sponge", play: "scrub", done: "Breakfast will have a plate." },
  { id: "dinner", name: "Dinner", x: 1996, y: 830, icon: "spaghetti", play: "cook", done: "Fed people think better." },
  { id: "laundry", name: "Laundry", x: 2512, y: 548, icon: "tshirt", play: "sort", done: "Clean socks at 8 AM. Luxury." },
  { id: "mail", name: "Mail", x: 1600, y: 1348, icon: "letter", play: "sort", done: "You found the letter that mattered." },
  { id: "grill", name: "Burgers", x: 562, y: 494, icon: "patty", play: "stop", done: "The neighbours are impressed." },
  { id: "plants", name: "Plants", x: 1186, y: 1010, icon: "can", play: "stop", done: "They look less judgemental." },
  { id: "mirror", name: "Mirror", x: 1465, y: 390, icon: "towel", play: "scrub", done: "Now you can face the morning." },
  { id: "bike", name: "Bike", x: 2500, y: 735, icon: "wrench", play: "stop", done: "Tomorrow You arrives on two wheels." },
  { id: "trash", name: "Trash", x: 1672, y: 958, icon: "trash", play: "world", done: "The kitchen can breathe." },
  { id: "mow", name: "Lawn", x: 700, y: 600, icon: "mower", play: "world", done: "The city can stop writing letters." },
  { id: "vacuum", name: "Floors", x: 1220, y: 668, icon: "vacuum", play: "world", done: "Grandma will find nothing." },
  { id: "dog", name: "Walk Biscuit", x: 760, y: 500, icon: "ball", play: "world", done: "Best part of his day." },
  { id: "closet", name: "Guest room", ...up(538, 668), icon: "sweater", play: "sort", done: "A guest could sleep here now." },
  { id: "workout", name: "Two-minute workout", ...up(1306, 676), icon: "dumbbell", play: "stop", done: "Two minutes. Your body noticed." },
];

export const chore = (id: ChoreId) => CHORES.find((c) => c.id === id)!;

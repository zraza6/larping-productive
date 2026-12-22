import type { ChoreId } from "./chores";

import { up } from "../world";

export type LureId =
  | "tv" | "nap" | "plan" | "read" | "outfit" | "screws" | "playlist" | "carrots"
  | "mow" | "vacuum" | "dishes" | "laundry" | "mail" | "dinner" | "grill" | "plants"
  | "arcade" | "piano" | "guitar" | "games" | "treadmill";

/** Household objects that wake up, smile, and pull you in. Seven are alive every evening, and three more upstairs. */
export type Lure = {
  id: LureId;
  /** Where it catches you. */
  x: number;
  y: number;
  /** Where it stands in the picture, and how big it is. */
  bx: number;
  by: number;
  size: number;
  says: string;
  /** What you call it afterwards. */
  excuse: string;
  voice: string;
};

/** Upstairs: where it catches you, and where it stands. */
function lie(u: number, v: number, bu: number, bv: number) {
  const at = up(u, v), b = up(bu, bv);
  return { ...at, bx: b.x, by: b.y };
}

export const LURES: Lure[] = [
  { id: "tv", x: 1095, y: 858, bx: 1094, by: 802, size: 142, says: "One episode!", excuse: "one episode", voice: "tv" },
  { id: "nap", x: 1075, y: 420, bx: 962, by: 455, size: 150, says: "Five minutes…", excuse: "a power nap", voice: "lure-nap" },
  { id: "plan", x: 1898, y: 412, bx: 1882, by: 352, size: 92, says: "Colour-code me!", excuse: "colour-coding the plan", voice: "lure-plan" },
  { id: "read", x: 1950, y: 512, bx: 1986, by: 490, size: 134, says: "How to finally start!", excuse: "a book about starting", voice: "lure-hello" },
  { id: "outfit", x: 1200, y: 398, bx: 1230, by: 380, size: 186, says: "What will you wear?", excuse: "choosing an outfit", voice: "mirror" },
  { id: "screws", x: 2330, y: 482, bx: 2335, by: 388, size: 84, says: "Sort us by size!", excuse: "sorting screws by size", voice: "lure-hello" },
  { id: "playlist", x: 1200, y: 852, bx: 1206, by: 792, size: 92, says: "Playlist first, baby.", excuse: "the perfect playlist", voice: "lure-playlist" },
  { id: "carrots", x: 668, y: 342, bx: 640, by: 322, size: 104, says: "Believe in us!", excuse: "checking on the carrots", voice: "lure-hello" },
  { id: "mow", x: 700, y: 668, bx: 700, by: 644, size: 118, says: "The lawn is laughing!", excuse: "mowing the lawn", voice: "mower-voice" },
  { id: "vacuum", x: 1268, y: 915, bx: 1268, by: 888, size: 112, says: "Feel the power!", excuse: "vacuuming", voice: "lure-hello" },
  { id: "dishes", x: 1762, y: 876, bx: 1764, by: 792, size: 98, says: "Wash us, darling.", excuse: "the dishes", voice: "lure-dishes" },
  { id: "laundry", x: 2512, y: 580, bx: 2572, by: 668, size: 116, says: "Hug me, I'm warm!", excuse: "the laundry", voice: "lure-hello" },
  { id: "mail", x: 1600, y: 1348, bx: 1601, by: 1330, size: 118, says: "Pizza offers!", excuse: "reading the mail", voice: "lure-hello" },
  { id: "dinner", x: 1990, y: 880, bx: 2004, by: 850, size: 172, says: "Open me again.", excuse: "checking the fridge", voice: "fridge" },
  { id: "grill", x: 562, y: 494, bx: 562, by: 470, size: 158, says: "It's a party!", excuse: "grilling for nobody", voice: "lure-hello" },
  { id: "plants", x: 1238, y: 958, bx: 1246, by: 1050, size: 122, says: "Talk to me.", excuse: "talking to a plant", voice: "lure-hello" },
  { id: "arcade", ...lie(316, 262, 254, 249), size: 186, says: "One more round!", excuse: "one more round", voice: "lure-arcade" },
  { id: "piano", ...lie(1098, 262, 1098, 234), size: 206, says: "Play me, maestro!", excuse: "becoming a pianist", voice: "lure-piano" },
  { id: "guitar", ...lie(1204, 262, 1194, 230), size: 146, says: "Learn one song!", excuse: "learning one song", voice: "lure-hello" },
  { id: "games", ...lie(486, 258, 545, 228), size: 112, says: "Just one turn!", excuse: "a quick board game", voice: "lure-hello" },
  { id: "treadmill", ...lie(1180, 690, 1088, 686), size: 196, says: "Run nowhere!", excuse: "running nowhere", voice: "lure-treadmill" },
];

/** A lure never wakes up on top of a chore that is real tonight. */
export const sameThing = (lure: LureId, chore: ChoreId) => (lure as string) === chore;

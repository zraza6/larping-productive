import { BALCONY, up } from "../world";

/** Small things that quietly help. Always green. */
export const HELPERS = [
  { id: "coffee", name: "One coffee", x: 1700, y: 836, icon: "coffee", done: "You move faster." },
  { id: "phone", name: "Phone in drawer", x: 1078, y: 398, icon: "key", done: "No messages for a while." },
  { id: "friend", name: "Tell a friend", x: 1558, y: 772, icon: "heart", done: "Said out loud, it got real." },
  { id: "stars", name: "Look at the stars", ...BALCONY, icon: "fx-star", done: "Nothing up there is urgent." },
] as const;
export type HelperId = (typeof HELPERS)[number]["id"];

export type EventId = "power" | "wifi" | "cat" | "van" | "mom";
export const EVENTS: Record<EventId, string> = {
  power: "Power cut! Breaker: garage.",
  wifi: "Wi-Fi is down. Go, go, go!",
  cat: "The cat is on your keyboard.",
  van: "Ice cream van!",
  mom: "Mom is calling.",
};

/** Hidden around the house. True things, short enough to remember. */
export const NOTES = [
  { x: 128, y: 205, text: "You are dodging a feeling, not a task." },
  { x: 1978, y: 1030, text: "Make it smaller, not nicer." },
  { x: 1392, y: 415, text: "If it is seven o'clock, then I open the file." },
  { x: 2664, y: 1250, text: "Starting is what makes you feel ready." },
  { x: 2150, y: 660, text: "Forgive yesterday. Start today." },
  { ...up(770, 284), text: "Reading about it is not doing it." },
];

export type ChallengeId = "grass" | "nolarp" | "urgent" | "shake" | "pets" | "early" | "notes" | "perfect" | "mirror" | "combo" | "wall";
export const CHALLENGES: Record<ChallengeId, { name: string; text: string; icon: string }> = {
  grass: { name: "Touch grass", text: "Clear your head on the lawn", icon: "clover" },
  nolarp: { name: "No detours", text: "Win without one detour", icon: "trophy" },
  urgent: { name: "It can wait", text: "Never let an URGENT win", icon: "bolt-z" },
  shake: { name: "Shake it off", text: "Shake off 3 messages", icon: "ball" },
  pets: { name: "Good human", text: "Pet the dog and the cat", icon: "heart" },
  early: { name: "Early bird", text: "Win before 22:30", icon: "fx-clock" },
  notes: { name: "Paper trail", text: "Find 3 sticky notes", icon: "note" },
  perfect: { name: "Clean hands", text: "A chore with no mistakes", icon: "plate" },
  mirror: { name: "Self-reflection", text: "Look in the mirror", icon: "towel" },
  combo: { name: "In the zone", text: "2 flawless duels in a row", icon: "fx-star" },
  wall: { name: "Not now", text: "Send away 8 messages", icon: "cheese" },
};

export const HEROES = [
  { id: "a", name: "Maya", voice: "f" },
  { id: "b", name: "Leo", voice: "m" },
  { id: "c", name: "Ines", voice: "f" },
  { id: "d", name: "Theo", voice: "m" },
] as const;
export type HeroId = (typeof HEROES)[number]["id"];

export const FOODS = [
  "egg", "pickles", "pizza", "milk", "banana", "cheese", "mayo", "spaghetti", "tomato", "sausage", "cereal", "chocolate",
];

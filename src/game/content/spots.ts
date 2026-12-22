export type Spot = {
  id: string;
  name: string;
  x: number;
  y: number;
  icon: string;
  pitch: string;
  /** Traps only feel like work. Helpers really help. */
  legit: boolean;
  result: string;
  minutes: number;
  voice?: string;
};

/** Things around the house that are never on the note. Most are traps, some quietly help. */
export const SPOTS: Spot[] = [
  { id: "tv", name: "One episode", x: 1095, y: 858, icon: "heart", pitch: "Twenty minutes. You work better when you are relaxed.", legit: false, result: "It was four episodes. It is always four.", minutes: 38, voice: "tv" },
  { id: "nap", name: "A quick power nap", x: 975, y: 494, icon: "pillow", pitch: "Every successful person naps. You read that somewhere.", legit: false, result: "You wake up in a different decade.", minutes: 45 },
  { id: "plan", name: "Colour-code the plan", x: 1898, y: 408, icon: "brochure", pitch: "Four highlighters. One plan. You would feel so in control.", legit: false, result: "The plan is gorgeous. The project has not noticed.", minutes: 30 },
  { id: "read", name: "Read about productivity", x: 1960, y: 512, icon: "flyer", pitch: "Chapter one: How to finally start.", legit: false, result: "You finished the chapter. You did not start.", minutes: 30 },
  { id: "outfit", name: "Choose tomorrow's outfit", x: 1200, y: 398, icon: "hoodie", pitch: "One less decision in the morning. That is just efficient.", legit: false, result: "You tried on nine things and picked the first.", minutes: 25 },
  { id: "screws", name: "Sort the screws by size", x: 2330, y: 480, icon: "bolt", pitch: "A place for everything. Everything in its place.", legit: false, result: "M4 with M4. M5 with M5. You with nothing.", minutes: 32 },
  { id: "playlist", name: "Build the focus playlist", x: 1200, y: 852, icon: "bolt-z", pitch: "You work better with the right music. Everyone does.", legit: false, result: "41 songs, sorted by mood. Zero steps done.", minutes: 28 },
  { id: "carrots", name: "Check on the carrots", x: 668, y: 342, icon: "tomato", pitch: "They grow better when somebody believes in them.", legit: false, result: "The carrots are the same. They are carrots.", minutes: 18 },
  { id: "coffee", name: "Make one coffee", x: 1668, y: 886, icon: "coffee", pitch: "One. You said one.", legit: true, result: "One coffee, back to it. You move faster for a while.", minutes: 6 },
  { id: "tell", name: "Tell a friend your plan", x: 1572, y: 846, icon: "postcard", pitch: "Say it out loud: when, where, and the first small step.", legit: true, result: "Said out loud, it got real. One step is already done.", minutes: 8 },
  { id: "phone", name: "Put the phone in a drawer", x: 1078, y: 398, icon: "key", pitch: "It would only be for a while. It feels rude.", legit: true, result: "The house goes quiet. No messages for a while.", minutes: 3 },
];

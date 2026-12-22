export type SpotKind = "book" | "screen" | "headphones" | "cup" | "broom" | "phone" | "paper" | "lamp";

export type Quest = {
  title: string;
  kind: SpotKind;
  /** What the object whispers to you. Must not give the answer away. */
  pitch: string;
  larp: boolean;
  /** Shown after you commit to it. */
  reveal: string;
};

export type LocationId = "bedroom" | "library" | "cafe";

export type Evening = {
  location: LocationId;
  place: string;
  project: string;
  intro: string;
  steps: string[];
  quests: Quest[];
};

/** Saved evenings: the game is always playable, even with no AI available. */
export const EVENINGS: Evening[] = [
  {
    location: "bedroom",
    place: "Your bedroom",
    project: "the database project",
    intro: "Due at 9 AM. You have opened the folder twice this week. Both times to rename it.",
    steps: [
      "Open the actual file",
      "Create one ugly table",
      "Write one query that fails",
      "Fix the query",
      "Add the second table",
      "Write three lines of README",
      "Run it from scratch",
      "Fix the thing that broke",
      "Export and upload",
    ],
    quests: [
      { title: "Colour-code the plan", kind: "paper", larp: true, pitch: "Four highlighters. One plan. You will feel so in control.", reveal: "The plan is gorgeous. The project has not noticed." },
      { title: "Build the focus playlist", kind: "headphones", larp: true, pitch: "You work better with the right music. Everyone does.", reveal: "41 songs, sorted by mood. Zero lines written." },
      { title: "Save 12 tabs for later", kind: "screen", larp: true, pitch: "All of these look relevant to the project.", reveal: "Later is not a time of day." },
      { title: "Deep-clean the desk", kind: "broom", larp: true, pitch: "Clear desk, clear mind.", reveal: "You alphabetised the cables." },
      { title: "Watch 'How I study 12 hours'", kind: "phone", larp: true, pitch: "Learn from someone who already does this well.", reveal: "They studied. You watched." },
      { title: "Reread the requirements", kind: "book", larp: false, pitch: "It is one boring page. You think you remember it.", reveal: "Half of what you feared is not even required." },
      { title: "Message your teammate", kind: "phone", larp: false, pitch: "Ask the embarrassing question you have been sitting on.", reveal: "They answered in one minute. You were stuck for a week." },
      { title: "Delete the login page", kind: "screen", larp: false, pitch: "Nobody asked for it, but it was your favourite idea.", reveal: "Smaller project. Same grade. Lighter monster." },
    ],
  },
  {
    location: "library",
    place: "The campus library",
    project: "the lab report",
    intro: "You came here to be serious. You have been choosing a seat for twenty minutes.",
    steps: [
      "Write the title",
      "Paste the raw numbers",
      "Plot one ugly chart",
      "Say what the chart shows",
      "Write a bad conclusion",
      "Make the conclusion less bad",
      "Add the sources",
      "Read it once, out loud-ish",
      "Send the PDF",
    ],
    quests: [
      { title: "Photograph your setup", kind: "phone", larp: true, pitch: "Post it. Now you are accountable.", reveal: "17 likes. The report is still untitled." },
      { title: "Borrow five thick books", kind: "book", larp: true, pitch: "A serious report needs serious sources.", reveal: "They make an excellent pillow." },
      { title: "Compare note-taking apps", kind: "screen", larp: true, pitch: "The right system would save you hours.", reveal: "You now have three empty systems." },
      { title: "Rewrite your notes neatly", kind: "paper", larp: true, pitch: "You will remember it better in nice handwriting.", reveal: "Same notes. Nicer. Still not a report." },
      { title: "Find a better seat", kind: "lamp", larp: true, pitch: "The light is wrong here. You cannot think in this light.", reveal: "The light was fine." },
      { title: "Ask the lab assistant", kind: "cup", larp: false, pitch: "They are right there. You would have to admit you are lost.", reveal: "One question saved you an hour." },
      { title: "Check last year's example", kind: "paper", larp: false, pitch: "Two pages. Plain. A little disappointing.", reveal: "So that is all they want. You can do that." },
      { title: "Leave your phone in the locker", kind: "phone", larp: false, pitch: "It is a long walk for such a small thing.", reveal: "The room just got quieter." },
    ],
  },
  {
    location: "cafe",
    place: "The corner café",
    project: "the job application",
    intro: "You told three people you were applying. That felt almost as good as applying.",
    steps: [
      "Open the form",
      "Type your own name",
      "List one real project",
      "Explain it in two sentences",
      "Answer the scary question badly",
      "Answer it a bit better",
      "Attach the CV you have",
      "Check the email address",
      "Press send",
    ],
    quests: [
      { title: "Redesign your CV", kind: "paper", larp: true, pitch: "A new font could change everything.", reveal: "Your experience is now in a nicer font." },
      { title: "Read 30 interview stories", kind: "screen", larp: true, pitch: "Know what you are getting into.", reveal: "You are now afraid of a company you have not applied to." },
      { title: "Order another coffee", kind: "cup", larp: true, pitch: "One more and you will be unstoppable.", reveal: "You are now anxious and faster at it." },
      { title: "Announce it online", kind: "phone", larp: true, pitch: "'Excited for what comes next.' People love that.", reveal: "Nothing has come next. You have not sent it." },
      { title: "Plan your first year there", kind: "book", larp: true, pitch: "Employers like people with vision.", reveal: "A five-stage plan for a job you have not applied to." },
      { title: "Ask a friend to read it", kind: "phone", larp: false, pitch: "It is not ready. They will see that it is not ready.", reveal: "They found one typo and said it was good." },
      { title: "Reuse last year's answer", kind: "paper", larp: false, pitch: "It feels like cheating. It is your own text.", reveal: "Past You did something useful for once." },
      { title: "Cross out what they don't ask", kind: "lamp", larp: false, pitch: "Half of your list is not in the form. It hurts to drop it.", reveal: "The form was shorter than your fear of it." },
    ],
  },
];

export const DISTRACTIONS = [
  "1 new reel",
  "lol look at this",
  "typing…",
  "next episode in 5",
  "10 study hacks",
  "u up?",
  "flash sale",
  "someone is live",
  "new update ready",
  "quick question",
];

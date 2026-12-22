import type { Plan } from "./content";

export const DEFAULT_TASK = "my university project";

const KINDS: { match: RegExp; steps: string[] }[] = [
  {
    match: /\b(code|coding|app|website|site|program\w*|bug|database|hackathon|script|deploy|game)\b/i,
    steps: ["Open the project folder", "Read the last thing you wrote", "Write one line that runs", "Make the ugliest version work", "Fix the one thing that blocks you", "Test it once, like a stranger", "Write three lines of README", "Send it"],
  },
  {
    match: /\b(exam|study\w*|learn\w*|course|test|maths?|physics|chapter|revis\w*|lecture)\b/i,
    steps: ["Open the notes at page one", "Write down what will be asked", "Solve one easy exercise", "Solve one you got wrong", "Explain it out loud in one minute", "Do one old exam question", "List the two things you still miss", "Pack your bag for tomorrow"],
  },
  {
    match: /\b(cv|resume|job|apply|application|internship|interview|cover letter|portfolio)\b/i,
    steps: ["Open the form", "Type your own name", "List one real project", "Explain it in two sentences", "Answer the scary question badly", "Answer it a bit better", "Attach the CV you already have", "Press send"],
  },
  {
    match: /\b(email|e-mail|call|reply|message|phone|text|appointment|doctor|dentist)\b/i,
    steps: ["Find the number or the thread", "Write the one thing you need", "Write a first line, any first line", "Say it out loud once", "Cut the apology in half", "Read it as the other person", "Take one breath", "Send it, or press call"],
  },
  {
    match: /\b(gym|run\w*|workout|exercise|diet|sleep|walk)\b/i,
    steps: ["Put the shoes by the door", "Pick the shortest version", "Decide the hour", "Tell one person", "Change clothes", "Do two minutes", "Do two more", "Write down that you did it"],
  },
  {
    match: /\b(clean\w*|tidy|room|laundry|move|moving|pack\w*|garage)\b/i,
    steps: ["Pick one corner", "Fill one bag with trash", "Put five things where they live", "Clear one surface", "Start one load of washing", "Do the corner you avoid", "Take the bag outside", "Open a window and stop"],
  },
];

const GENERAL = ["Open the actual file", "Write what 'done' means in one line", "Do the smallest ugly version", "Fix the worst part", "Ask one person one question", "Do the boring middle bit", "Read it once from the top", "Send it"];

export function shortName(task: string): string {
  const clean = task.replace(/[\p{C}<>"`{}]/gu, "").replace(/\s+/g, " ").trim().replace(/[.!?]+$/, "");
  if (!clean) return DEFAULT_TASK;
  return clean.length > 42 ? `${clean.slice(0, 40).trimEnd()}…` : clean;
}

/** Splits any task into eight small steps without the AI. */
export function planLocally(task: string): Plan {
  const kind = KINDS.find((k) => k.match.test(task));
  return { project: shortName(task), steps: kind?.steps ?? GENERAL, pings: [], clues: {}, source: "rules" };
}

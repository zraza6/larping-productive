/** What people avoid. Each one is the same monster in a different costume. */
export type TaskId = "exam" | "project" | "job" | "email" | "room" | "gym";

export type Task = {
  id: TaskId;
  name: string;
  /** What the AI is asked to plan. */
  asks: string;
  steps: string[];
};

export const TASKS: Task[] = [
  { id: "project", name: "The Project", asks: "a university project with a deadline", steps: ["Open the project folder", "Read the last thing you wrote", "Write one line that works", "Make the ugliest version", "Fix the one thing that blocks you", "Test it once, like a stranger", "Write three lines about it", "Send it"] },
  { id: "exam", name: "The Exam", asks: "studying for an exam", steps: ["Open the notes at page one", "Write down what will be asked", "Solve one easy exercise", "Solve one you got wrong", "Explain it out loud in one minute", "Do one old exam question", "List the two things you still miss", "Pack your bag for tomorrow"] },
  { id: "job", name: "The Job", asks: "sending a job or internship application", steps: ["Open the form", "Type your own name", "List one real project", "Explain it in two sentences", "Answer the scary question badly", "Answer it a bit better", "Attach the CV you already have", "Press send"] },
  { id: "email", name: "The Email", asks: "answering an awkward email they have ignored for days", steps: ["Find the thread", "Read it once, to the end", "Write the one thing you need", "Write any first line", "Cut the apology in half", "Read it as the other person", "Take one breath", "Send it"] },
  { id: "room", name: "The Room", asks: "cleaning a very messy room", steps: ["Pick one corner", "Fill one bag with trash", "Put five things where they live", "Clear one surface", "Start one load of washing", "Do the corner you avoid", "Take the bag outside", "Open a window and stop"] },
  { id: "gym", name: "The Workout", asks: "starting to exercise again after months", steps: ["Put the shoes by the door", "Pick the shortest version", "Decide the hour", "Tell one person", "Change clothes", "Do two minutes", "Do two more", "Write down that you did it"] },
];

export const task = (id: TaskId) => TASKS.find((t) => t.id === id)!;

/** Tonight's plan: eight real steps and the distractions that would tempt this person. */
export type Plan = { task: TaskId; name: string; steps: string[]; pings: string[]; source: "ai" | "rules" };

export const STEP_COUNT = 8;

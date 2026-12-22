// Lets Node run the game's TypeScript directly: "./world" -> "./world.ts", "@/x" -> "src/x".
import { registerHooks } from "node:module";

const src = new URL("../src/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    let s = specifier.startsWith("@/") ? src + specifier.slice(2) : specifier;
    if (/^(\.|file:)/.test(s) && !/\.(ts|mjs|js|json)$/.test(s)) s += ".ts";
    return next(s, context);
  },
});

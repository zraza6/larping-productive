// Lets Node run the game's TypeScript directly: "./world" -> "./world.ts", "@/x" -> "src/x", folders -> "index.ts".
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";

const src = new URL("../src/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    let s = specifier.startsWith("@/") ? src + specifier.slice(2) : specifier;
    if (!context.parentURL?.includes("node_modules") && /^(\.|file:)/.test(s) && !/\.(ts|mjs|js|json)$/.test(s)) {
      const file = new URL(`${s}.ts`, context.parentURL);
      s = existsSync(file) ? file.href : new URL(`${s}/index.ts`, context.parentURL).href;
    }
    return next(s, context);
  },
});

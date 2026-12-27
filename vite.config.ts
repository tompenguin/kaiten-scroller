import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";
import { highlight } from "./demo/highlight.ts";

/** Lets the examples import the local source by its package name */
export const alias = {
  "kaiten-scroller": new URL("./src/index.ts", import.meta.url).pathname,
};

export default defineConfig({
  plugins: [vue(), highlight()],
  resolve: { alias },
  test: { include: ["src/**/*.test.ts"] },
});

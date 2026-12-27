import { defineConfig } from "vite";
import { highlight } from "./highlight.ts";

export default defineConfig({ plugins: [highlight()] });

import { defineConfig } from "astro/config";
import { alias } from "../../vite.config.ts";

export default defineConfig({
  devToolbar: { enabled: false },
  vite: { resolve: { alias } },
});

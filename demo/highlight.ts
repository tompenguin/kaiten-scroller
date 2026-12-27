import { readFile } from "node:fs/promises";
import { codeToHtml } from "shiki";
import type { Plugin } from "vite";

const QUERY = "?highlight";

/** Turns `*?highlight` imports into highlighted HTML at build time */
export function highlight(): Plugin {
  return {
    name: "highlight",
    enforce: "pre",
    async load(id) {
      if (!id.endsWith(QUERY)) return;
      const path = id.slice(0, -QUERY.length);
      this.addWatchFile(path);
      const code = await readFile(path, "utf8");
      const html = await codeToHtml(code.trimEnd(), {
        lang: "html",
        theme: "github-dark",
      });
      return `export default ${JSON.stringify(html)}`;
    },
  };
}

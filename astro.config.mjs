import { defineConfig } from "astro/config";
import { unified } from "@astrojs/markdown-remark";
import rehypeMermaid from "rehype-mermaid";
import remarkGfm from "remark-gfm";
import remarkTableNoWrap from "./scripts/remark-table-nowrap.mjs";

export default defineConfig({
  site: "https://namonak.github.io",
  output: "static",
  trailingSlash: "always",
  markdown: {
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["mermaid"],
    },
    processor: unified({
      remarkPlugins: [remarkGfm, remarkTableNoWrap],
      rehypePlugins: [rehypeMermaid],
      remarkRehype: {
        footnoteLabel: "참고 자료",
      },
    }),
  },
});

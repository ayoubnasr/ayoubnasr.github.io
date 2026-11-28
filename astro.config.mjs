import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

// TODO: replace USERNAME. Name the GitHub repo USERNAME.github.io for the short URL (no `base` needed).
export default defineConfig({
  site: 'https://ayoubnasr.github.io',
  markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] },
});

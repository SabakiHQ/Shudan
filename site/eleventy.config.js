import { readdirSync } from "node:fs";
import vm from "node:vm";
import { EleventyHtmlBasePlugin } from "@11ty/eleventy";
import * as esbuild from "esbuild";
import { releaseTags } from "./lib/git.js";
import { posts } from "./lib/markdown.js";
import { buildFrozenBoards } from "./lib/versions.js";

const fonts = "node_modules/@fontsource-variable/open-sans/files";

const escape = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;");

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);
  eleventyConfig.setLibrary("md", posts);

  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy({
    "../css": "assets/shudan",
    "../demo/demo.css": "assets/playground.css",
    [`${fonts}/open-sans-latin-wght-normal.woff2`]:
      "assets/fonts/open-sans.woff2",
    [`${fonts}/open-sans-latin-wght-italic.woff2`]:
      "assets/fonts/open-sans-italic.woff2",
  });

  // The playground is the repository's demo; the site only wraps it. Pages
  // about a release get the boards as they were at that release.
  eleventyConfig.on("eleventy.before", async () => {
    await esbuild.build({
      entryPoints: { site: "js/site.js", playground: "../demo/main.js" },
      outdir: "_site/assets/js",
      bundle: true,
      minify: true,
      format: "iife",
      target: "es2020",
      logLevel: "warning",
    });

    await buildFrozenBoards("_site");
  });

  for (let dir of ["js", "lib", "../demo", "../src", "../css", "../docs"]) {
    eleventyConfig.addWatchTarget(dir);
  }

  // A post with `release: vX.Y.Z` is published once that tag exists, so it
  // can be written alongside the changes it describes. The development
  // server shows it early, marked as a draft.
  let tags = new Set(releaseTags().map(({ tag }) => tag));
  let published = (tag) =>
    tags.has(tag) || process.env.ELEVENTY_RUN_MODE !== "build";

  eleventyConfig.addPreprocessor("unreleased", "md", (data) => {
    if (data.release != null && !published(data.release)) return false;
  });

  // Images sit next to their post, in a folder named after its tag.
  for (let entry of readdirSync("pages/changelog", { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (/^v\d/.test(entry.name) && !published(entry.name)) continue;

    eleventyConfig.addPassthroughCopy(
      `pages/changelog/${entry.name}/*.{png,jpg,gif,svg,webp}`,
    );
  }

  // {% board "preview-stone", "Optional caption" %}: a preset of js/site.js
  eleventyConfig.addShortcode(
    "board",
    (name, caption) =>
      `<figure class="board" data-board="${escape(name)}"${
        caption ? ` data-caption="${escape(caption)}"` : ""
      }></figure>`,
  );

  // {% customboard %}{ signMap: [...], play: true, props: {...} }{% endcustomboard %}:
  // a one-off board, described the way the presets are
  eleventyConfig.addPairedShortcode("customboard", (source) => {
    let preset = vm.runInNewContext(`(${source})`);
    let json = JSON.stringify(preset).replace(/</g, "\\u003c");

    return `<figure class="board" data-board=""><script type="application/json">${json}</script></figure>`;
  });

  // {% compare "before.png", "after.png", "Caption", 320 %}: two images of
  // the same size under a slider, optionally at a width in pixels
  eleventyConfig.addShortcode(
    "compare",
    (before, after, caption, width) =>
      `<figure class="compare"><div class="compare-frame"${
        width ? ` style="width: ${Number(width)}px"` : ""
      }>` +
      `<img src="${escape(after)}" alt="After" />` +
      `<img class="compare-before" src="${escape(before)}" alt="Before" />` +
      `<span class="compare-label">Before</span><span class="compare-label">After</span>` +
      `<input type="range" min="0" max="100" value="50" aria-label="Show more of the image before or after" />` +
      `</div>${caption ? `<figcaption>${escape(caption)}</figcaption>` : ""}</figure>`,
  );

  eleventyConfig.addFilter("date", (day) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }),
  );

  eleventyConfig.addFilter("forTag", (releases, tag) =>
    releases.find((release) => release.tag === tag),
  );

  // Posts and the releases without one, newest first
  eleventyConfig.addFilter("changelog", (entries = [], releases) =>
    [
      ...entries.map((entry) => {
        let release = releases.find(({ tag }) => tag === entry.data.release);

        return {
          post: true,
          draft: entry.data.release != null && !tags.has(entry.data.release),
          tag: entry.data.release,
          title: entry.data.title,
          summary: entry.data.summary,
          url: entry.url,
          date: release?.date ?? entry.data.date?.toISOString().slice(0, 10),
        };
      }),
      ...releases
        .filter((release) => !release.hasPost)
        .map((release) => ({ ...release, url: `/changelog/${release.tag}/` })),
    ].sort((a, b) => (b.date ?? "9").localeCompare(a.date ?? "9")),
  );

  return {
    dir: { input: "pages", output: "_site" },
    pathPrefix: process.env.SITE_PATH_PREFIX ?? "/Shudan/",
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
}

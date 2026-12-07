import { EleventyHtmlBasePlugin } from "@11ty/eleventy";
import * as esbuild from "esbuild";

const fonts = "node_modules/@fontsource-variable/open-sans/files";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);

  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy({
    "../css": "assets/shudan",
    "../demo/demo.css": "assets/playground.css",
    [`${fonts}/open-sans-latin-wght-normal.woff2`]:
      "assets/fonts/open-sans.woff2",
    [`${fonts}/open-sans-latin-wght-italic.woff2`]:
      "assets/fonts/open-sans-italic.woff2",
  });

  // The playground is the repository's demo; the site only wraps it.
  eleventyConfig.on("eleventy.before", () =>
    esbuild.build({
      entryPoints: { site: "js/site.js", playground: "../demo/main.js" },
      outdir: "_site/assets/js",
      bundle: true,
      minify: true,
      format: "iife",
      target: "es2020",
      logLevel: "warning",
    }),
  );

  for (let dir of ["js", "lib", "../demo", "../src", "../css", "../docs"]) {
    eleventyConfig.addWatchTarget(dir);
  }

  eleventyConfig.addFilter("date", (day) =>
    new Date(`${day}T00:00:00Z`).toLocaleDateString("en", {
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    }),
  );

  return {
    dir: { input: "pages", output: "_site" },
    pathPrefix: process.env.SITE_PATH_PREFIX ?? "/Shudan/",
    htmlTemplateEngine: "njk",
  };
}

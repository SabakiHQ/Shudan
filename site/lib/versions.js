import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import { git, releaseTags, root } from "./git.js";

const cache = path.join(root, "site/.cache/versions");

// What the live boards and the playground are made of: Shudan itself, the
// demo, and the script with the boards' presets.
const files = ["src", "css", "demo", "site/js"];

let frozen;

// Releases whose pages show the live boards as they were at that release,
// which is every release tagged since the boards' script exists.
export const frozenVersions = () =>
  (frozen ??= releaseTags().filter(
    ({ tag }) => git("ls-tree", "--name-only", tag, "site/js/site.js") !== "",
  ));

export const isFrozen = (version) =>
  frozenVersions().some((release) => release.version === version);

// The latest release, which the landing page and the playground show. Empty
// until a release has been tagged with the site in it.
export function stableVersion() {
  let [latest] = releaseTags();
  return latest != null && isFrozen(latest.version) ? latest.version : "";
}

// Bundles the boards and the playground of each of those releases from its
// tag, into assets/versions/<version>/ of the output, laid out like assets/.
export async function buildFrozenBoards(output) {
  for (let { tag, version } of frozenVersions()) {
    let source = path.join(cache, version);
    let target = path.join(output, "assets/versions", version);

    rmSync(source, { recursive: true, force: true });
    mkdirSync(source, { recursive: true });
    execFileSync("tar", ["-x", "-C", source], {
      input: execFileSync("git", ["archive", tag, ...files], {
        cwd: root,
        maxBuffer: 256 * 1024 * 1024,
      }),
    });

    await esbuild.build({
      entryPoints: {
        site: path.join(source, "site/js/site.js"),
        playground: path.join(source, "demo/main.js"),
      },
      outdir: path.join(target, "js"),
      bundle: true,
      minify: true,
      format: "iife",
      target: "es2020",
      logLevel: "warning",
    });

    cpSync(path.join(source, "css"), path.join(target, "shudan"), {
      recursive: true,
    });
    cpSync(
      path.join(source, "demo/demo.css"),
      path.join(target, "playground.css"),
    );
  }
}

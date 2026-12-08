import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import { git, releaseTags, root } from "./git.js";

const cache = path.join(root, "site/.cache/versions");

// What the live boards are made of: Shudan itself, and the script with the
// boards' presets and its sample data.
const files = ["src", "css", "demo/data.js", "site/js"];

let frozen;

// Releases whose pages show the live boards as they were at that release,
// which is every release tagged since the boards' script exists.
export const frozenVersions = () =>
  (frozen ??= releaseTags().filter(
    ({ tag }) => git("ls-tree", "--name-only", tag, "site/js/site.js") !== "",
  ));

export const isFrozen = (version) =>
  frozenVersions().some((release) => release.version === version);

// Bundles the boards of each of those releases from its tag, into
// assets/versions/<version>/ of the output.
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
      entryPoints: [path.join(source, "site/js/site.js")],
      outfile: path.join(target, "site.js"),
      bundle: true,
      minify: true,
      format: "iife",
      target: "es2020",
      logLevel: "warning",
    });

    cpSync(path.join(source, "css"), path.join(target, "shudan"), {
      recursive: true,
    });
  }
}

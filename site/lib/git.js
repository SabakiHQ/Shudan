import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../..", import.meta.url));

export const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trimEnd();

// Stable release tags, newest first, as [{tag, version, parts}].
export function releaseTags() {
  return git("tag", "--list", "v*")
    .split("\n")
    .map((tag) => /^v((\d+)\.(\d+)\.(\d+))$/.exec(tag))
    .filter((match) => match != null)
    .map(([tag, version, ...parts]) => ({
      tag,
      version,
      parts: parts.map(Number),
    }))
    .sort((a, b) => compare(b.parts, a.parts));
}

export const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

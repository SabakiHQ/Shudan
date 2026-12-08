import { readFileSync } from "node:fs";
import path from "node:path";
import { git, releaseTags, root } from "../../lib/git.js";
import { stableVersion } from "../../lib/versions.js";

const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

export default {
  name: "Shudan",
  package: pkg.name,
  description: pkg.description,
  url: "https://sabakihq.github.io/Shudan/",
  repo: "SabakiHQ/Shudan",
  repoUrl: "https://github.com/SabakiHQ/Shudan",
  npmUrl: `https://www.npmjs.com/package/${pkg.name}`,
  sabakiUrl: "https://sabaki.yichuanshen.de/",
  commit: git("rev-parse", "--short", "HEAD"),
  tags: releaseTags().map(({ tag }) => tag),
  stable: stableVersion(),
};

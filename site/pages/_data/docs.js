import { readFileSync } from "node:fs";
import path from "node:path";
import { compare, git, releaseTags, root } from "../../lib/git.js";
import { renderDocs } from "../../lib/markdown.js";
import { isFrozen } from "../../lib/versions.js";

// Each release's docs are rendered from docs/README.md at its tag, so no
// copies are kept. Releases before this one aren't listed.
const first = [1, 8, 0];

export default function () {
  let versions = releaseTags()
    .filter(({ parts }) => compare(parts, first) >= 0)
    .map(({ tag, version }) => ({
      id: version,
      label: version,
      tag,
      date: git("log", "-1", "--format=%cs", tag),
      frozen: isFrozen(version),
      source: `https://github.com/SabakiHQ/Shudan/blob/${tag}/docs/README.md`,
      ...renderDocs(git("show", `${tag}:docs/README.md`)),
    }));

  if (versions.length === 0 && process.env.CI) {
    throw new Error(
      "No release tags found. The checkout needs fetch-depth: 0.",
    );
  }

  let next = {
    id: "next",
    label: "next",
    source: "https://github.com/SabakiHQ/Shudan/blob/master/docs/README.md",
    ...renderDocs(readFileSync(path.join(root, "docs/README.md"), "utf8")),
  };

  let latest = versions[0] ?? next;
  let all = [next, ...versions].map((doc) => ({
    ...doc,
    url: `/docs/${doc.id}/`,
    isLatest: doc === latest,
    isNext: doc === next,
  }));

  return {
    latest: latest.id,
    ids: all.map((doc) => doc.id),
    versions: all,
    // The latest release is also served at /docs/, which is the address to
    // link to from outside.
    pages: [
      { ...all.find((doc) => doc.isLatest), url: "/docs/", isAlias: true },
      ...all,
    ],
  };
}

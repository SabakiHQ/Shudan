import { existsSync } from "node:fs";
import { renderNotes } from "./markdown.js";

const repo = "SabakiHQ/Shudan";

// Release notes come from the GitHub Releases of the repository.
// A GitHub Release may point to its page here. On that page the line would
// link to itself, so it is left out of the notes.
function withoutOwnLink({ body, tag_name: tag }) {
  return (body ?? "")
    .split("\n")
    .filter((line) => !line.includes(`/changelog/${tag}/`))
    .join("\n");
}

async function load() {
  let headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  let token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (token) headers.Authorization = `Bearer ${token}`;

  let releases = [];

  try {
    for (let page = 1; ; page++) {
      let response = await fetch(
        `https://api.github.com/repos/${repo}/releases?per_page=100&page=${page}`,
        { headers },
      );
      if (!response.ok) throw new Error(`GitHub answered ${response.status}`);

      let batch = await response.json();
      releases.push(...batch);
      if (batch.length < 100) break;
    }
  } catch (err) {
    if (process.env.CI) throw err;
    console.warn(`Skipping release notes: ${err.message}`);
  }

  return releases
    .filter((release) => !release.draft)
    .sort((a, b) => b.published_at.localeCompare(a.published_at))
    .map((release) => ({
      tag: release.tag_name,
      version: release.tag_name.replace(/^v/, ""),
      title: release.name || release.tag_name,
      date: release.published_at.slice(0, 10),
      prerelease: release.prerelease,
      url: release.html_url,
      html: renderNotes(withoutOwnLink(release), repo),
      // A post in pages/changelog/<tag>/ takes the place of the plain page.
      hasPost: existsSync(
        new URL(
          `../pages/changelog/${release.tag_name}/index.md`,
          import.meta.url,
        ),
      ),
    }));
}

let releases;

export const loadReleases = () => (releases ??= load());

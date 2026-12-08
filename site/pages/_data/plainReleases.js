import { loadReleases } from "../../lib/releases.js";

export default async () =>
  (await loadReleases()).filter((release) => !release.hasPost);

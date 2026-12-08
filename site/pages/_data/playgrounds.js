import { stableVersion } from "../../lib/versions.js";

// The playground of the latest release, and the one of master next to it.
// Until a release has the playground in it, there is only master's.
export default function () {
  let stable = stableVersion();

  return stable === ""
    ? [{ url: "/playground/", version: "" }]
    : [
        { url: "/playground/", version: stable },
        { url: "/playground/next/", version: "", isNext: true },
      ];
}

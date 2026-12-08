import { isFrozen } from "../../lib/versions.js";

const versionOf = (data) => data.release?.replace(/^v/, "");

export default {
  layout: "post.njk",
  tags: "post",
  boards: true,
  eleventyComputed: {
    // A post about a release shows the boards as they were at that release.
    boardVersion: (data) => (isFrozen(versionOf(data)) ? versionOf(data) : ""),
  },
};

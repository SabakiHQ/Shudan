# Shudan website

The source of <https://sabakihq.github.io/Shudan/>, built with
[Eleventy](https://www.11ty.dev/). Nothing here is a copy of something kept
elsewhere:

- **Docs** are rendered from `docs/README.md`, once per release tag (from 1.8.0
  on) and once for the working tree, which is published as "next". A
  `<!-- board: name -->` comment in the docs becomes a live board; the names are
  the presets in `js/site.js`.
- **Playground** is the demo in `demo/`, bundled as it is.
- **Changelog** lists the repository's GitHub Releases, fetched when the site is
  built. A release can have a post written for it, see below.

Pages about a release also run the live boards of that release. For every
release whose tag has `site/js/site.js`, the build bundles Shudan, its
stylesheet, the demo and the boards' presets from that tag, and the release's
docs and post load that bundle. The landing page and the playground use the
bundle of the latest release, so they show what npm installs; master's
playground is at `/playground/next/`. "next" docs and drafts use the working
tree, and so does everything until a release has been tagged with the site in
it.

## Changelog posts

A post is a Markdown file at `pages/changelog/<tag>/index.md`, with its images
next to it:

```md
---
title: Shudan 1.9.0
release: v1.9.0
summary: One or two sentences for the changelog page.
---

Markdown, with HTML wherever Markdown isn't enough.
```

The post takes the place of the release's plain page, and the notes from the
GitHub Release follow it under "All changes". It is published once its tag
exists, so it can be written alongside the changes it describes; until then only
the development server shows it, marked as a draft. A post without `release` is
published right away and needs a `date`.

Posts can use these:

- `{% board "preview-stone", "Caption" %}` puts in a live board, one of the
  presets in `js/site.js`.
- `{% customboard %}{ signMap: [[0, 1], [1, 0]], play: true, props: {} }{% endcustomboard %}`
  describes a board in place, the way the presets are written.
- `{% compare "before.webp", "after.webp", "Caption", 320 %}` shows two images
  of the same size under a slider, optionally at a width in pixels.

## Development

Install the dependencies of the repository and of the site, then start the
development server:

```
$ npm install
$ cd site
$ npm install
$ npm start
```

Restart the server after changing `eleventy.config.js` or a file in `lib/`.
`npm run build` writes the site to `site/_site`. The site is served from
`/Shudan/`; set `SITE_PATH_PREFIX` to build it for another path.

The `Site` workflow builds the site for every pull request, and publishes it
when master changes and after each release.

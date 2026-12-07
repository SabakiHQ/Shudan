# Shudan website

The source of <https://sabakihq.github.io/Shudan/>, built with
[Eleventy](https://www.11ty.dev/). Nothing here is a copy of something kept
elsewhere:

- **Docs** are rendered from `docs/README.md`, once per release tag (from 1.8.0
  on) and once for the working tree, which is published as "next". A
  `<!-- board: name -->` comment in the docs becomes a live board; the names are
  the presets in `js/site.js`.
- **Playground** is the demo in `demo/`, bundled as it is.
- **Release notes** are fetched from the repository's GitHub Releases.

## Development

Install the dependencies of the repository and of the site, then start the
development server:

```
$ npm install
$ cd site
$ npm install
$ npm start
```

`npm run build` writes the site to `site/_site`. The site is served from
`/Shudan/`; set `SITE_PATH_PREFIX` to build it for another path.

The `Site` workflow builds the site for every pull request, and publishes it
when master changes and after each release.

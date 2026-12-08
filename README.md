# Shudan Goban

[![CI](https://github.com/SabakiHQ/Shudan/actions/workflows/ci.yml/badge.svg)](https://github.com/SabakiHQ/Shudan/actions/workflows/ci.yml)

A highly customizable, low-level Preact Goban component.

![Screenshot](./screenshot.png)

## Features

- Resizable
- Board coordinates
- Easy customization
- Fuzzy stone placement
- Stone placing animation
- Board and stone markers
- Move preview stone
- Lines and arrows
- Heat and paint map
- Busy state
- Partial board

## Documentation

See the [documentation](https://sabakihq.github.io/Shudan/docs/), which is kept
for every release, or try Shudan in the
[playground](https://sabakihq.github.io/Shudan/playground/). The source of the
documentation is [docs/README.md](./docs/README.md).

## Tests

`npm test` runs the unit tests. `npm run test-layout` runs the tests that need
real layout; they run in Chrome, which has to be installed.

## Build Demo

Make sure you have Node.js 22 or later and npm installed. First, clone this
repository via Git, then install all dependencies with npm:

```
$ git clone https://github.com/SabakiHQ/Shudan
$ cd Shudan
$ npm install
```

Use the `build-demo` script to build the demo project:

```
$ npm run build-demo
```

You can use the `watch-demo` command for development:

```
$ npm run watch-demo
```

Open `demo/index.html` in your browser to run the demo. The demo is also the
playground on the website; see [site/README.md](./site/README.md) to build the
website.

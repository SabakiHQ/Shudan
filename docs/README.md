# Documentation

## Guide

### About Shudan

The Shudan Goban is the Goban component that powers
[Sabaki](https://sabaki.yichuanshen.de). It is licensed under the MIT license
and supports modern browsers. Shudan is written for
[Preact](https://preactjs.com/), but should work with
[React](https://reactjs.org) as well.

### Installation

Use npm to install:

```
$ npm install @sabaki/shudan
```

Then import it:

```js
import { h } from "preact";
import { Goban } from "@sabaki/shudan";

const CustomComponent = (props) => (
  <Goban vertexSize={24} signMap={props.signMap} />
);
```

Don't forget to include the `css/goban.css` file in your HTML:

```html
<link rel="stylesheet" href="path/to/css/goban.css" />
```

In this case, we assume you have a bundler set up correctly and Preact
installed.

### Using with React

Shudan works with React 18 or later. Have your bundler alias `preact` and
`preact/hooks` to `react`. With webpack:

```js
module.exports = {
  // ...
  resolve: {
    alias: {
      preact: "react",
      "preact/hooks": "react",
    },
  },
};
```

Vite takes the same object as `resolve.alias`, and esbuild as its `alias` build
option (`--alias:preact=react --alias:preact/hooks=react` on the command line).

The TypeScript definitions describe Preact components, which React's JSX types
don't accept. Cast the components once:

```ts
import type { ComponentType } from "react";
import { Goban as ShudanGoban, type GobanProps } from "@sabaki/shudan";

const Goban = ShudanGoban as unknown as ComponentType<GobanProps>;
```

### Board Representation

The board is represented by an array of arrays. Each of those subarrays
represent one row, all of the same size. We shall refer to this structure as a
**map**. For `signMap`, the subarrays consists of integers: `-1` denotes a white
stone, `1` a black stone, and `0` represents an empty vertex

#### Example

<!-- prettier-ignore -->
```js
[
  [ 0,  0,  1,  0, -1, -1,  1,  0, 0],
  [ 1,  0,  1, -1, -1,  1,  1,  1, 0],
  [ 0,  0,  1, -1,  0,  1, -1, -1, 0],
  [ 1,  1,  1, -1, -1, -1,  1, -1, 0],
  [ 1, -1,  1,  1, -1,  1,  1,  1, 0],
  [-1, -1, -1, -1, -1,  1,  0,  0, 0],
  [ 0, -1, -1,  0, -1,  1,  1,  1, 1],
  [ 0,  0,  0,  0,  0, -1, -1, -1, 1],
  [ 0,  0,  0,  0,  0,  0,  0, -1, 0]
]
```

<!-- board: sign-map -->

### Vertex Representation

Board positions are represented by a **vertex**, i.e. an array of the form
`[x, y]` where `x` and `y` are non-negative integers, zero-based coordinates.
`[0, 0]` denotes the upper left position of the board.

### Styling

Shudan only uses `<div>`, `<span>`, `<svg>`, `<g>`, `<rect>`, `<circle>`, and
`<path>` elements with class names prefixed with `shudan-`. Override the
background image for certain classes to customize the appearance:

```css
.shudan-goban-image {
  /* Board texture */
  background-image: url("./board.png");
}

.shudan-stone-image.shudan-sign_1 {
  /* Black stone */
  background-image: url("./black_stone.png");
}

.shudan-stone-image.shudan-sign_-1 {
  /* White stone */
  background-image: url("./white_stone.png");
}
```

The goban also has a size-specific class such as `shudan-board-9x9`,
`shudan-board-13x13`, or `shudan-board-19x19`. Its `data-shudan-board-width` and
`data-shudan-board-height` attributes expose the same dimensions separately.
Themes can use these hooks to replace the vector grid with a board image that
has its grid baked in:

```css
.shudan-board-9x9 .shudan-content {
  background: url("./board-9x9.png") center / 100% 100% no-repeat;
}

.shudan-board-9x9 .shudan-grid {
  display: none;
}

.shudan-board-13x13 .shudan-content {
  background: url("./board-13x13.png") center / 100% 100% no-repeat;
}

.shudan-board-13x13 .shudan-grid {
  display: none;
}

.shudan-board-19x19 .shudan-content {
  background: url("./board-19x19.png") center / 100% 100% no-repeat;
}

.shudan-board-19x19 .shudan-grid {
  display: none;
}
```

Target `.shudan-content` so the baked grid aligns with the vertex area. The
first and last intersections should be half a vertex apart from the image edges.
Sizes without a matching rule keep the regular board background and vector grid.
These simple rules assume the whole board is visible; themes that use `rangeX`
or `rangeY` must also crop and align their background accordingly.

Also override Shudan's default CSS custom properties to adjust the colors:

```css
.shudan-goban {
  --shudan-board-border-width: 0.25em;
  --shudan-board-border-color: #ca933a;

  --shudan-board-background-color: #ebb55b;
  --shudan-board-foreground-color: #5e2e0c;

  --shudan-black-background-color: #222;
  --shudan-black-foreground-color: #eee;

  --shudan-white-background-color: #fff;
  --shudan-white-foreground-color: #222;

  --shudan-preview-stone-scale: 0.9;
  --shudan-preview-stone-opacity: 0.5;
}
```

<!-- board: theme -->

Shudan adds random classes `.shudan-random_{n}` to `.shudan-stone-image`. By
default, `n = 0,...,4`. Pass `stoneVariationCounts` to configure independent
counts for black and white stones, for example `{1: 12, [-1]: 7}`. Invalid or
missing counts default to five. Say, you have white shell stone images with
different shell patterns. You can use the random classes to randomly assign a
different pattern to each stone:

```css
.shudan-stone-image.shudan-sign_-1 {
  background-image: url("white_stone_1.png");
}
.shudan-stone-image.shudan-sign_-1.shudan-random_1 {
  background-image: url("white_stone_2.png");
}
.shudan-stone-image.shudan-sign_-1.shudan-random_2 {
  background-image: url("white_stone_3.png");
}
.shudan-stone-image.shudan-sign_-1.shudan-random_3 {
  background-image: url("white_stone_4.png");
}
.shudan-stone-image.shudan-sign_-1.shudan-random_4 {
  background-image: url("white_stone_5.png");
}
```

Grid lines are `<rect>` elements with the class `.shudan-gridline` and either
`.shudan-horizontal` or `.shudan-vertical`. Lines on the edge of the board also
get `.shudan-boundary`, which helps on a partial board (`rangeX`, `rangeY`),
where the real edges otherwise look like the cut ones:

```css
.shudan-gridline.shudan-boundary {
  stroke: var(--shudan-board-foreground-color);
  stroke-width: 1px;
}
```

## API Reference

### `Goban` Component

All props are optional. The following props are supported:

#### DOM Props

- `id` `<string>`

  Sets the `id` attribute of the container element.

- `class`/`className` `<string>`

  Adds the specified classes to Shudan's own classes to the container element.

- `style` `<Object>`

  Adds the specified styles to Shudan's own styles to the container element.

- `innerProps` `<Object>`

  Applies other props to the container element.

#### Board Props

- `busy` `<boolean>` - Default: `false`

  Determines whether component is busy. When busy, no user input are accepted.

- `vertexSize` `<number>` - Default: `24`

  The width and height of a single vertex as a pixel number. Adjust this prop to
  change the size of the component.

  If you want to specify a maximum width and height instead, use the
  [`BoundedGoban`](#boundedgoban-component) component.

- `rangeX` `<[<integer>, <integer>]>` - Default: `[0, Infinity]`

  Only vertices with `x` value inside this range are displayed.

- `rangeY` `<[<integer>, <integer>]>` - Default: `[0, Infinity]`

  Only vertices with `y` value inside this range are displayed.

  <!-- board: partial -->

#### Coordinates Props

- `showCoordinates` `<boolean>` - Default: `false`

  Determines rendering of coordinates.

- `coordX` `<Function>` - Default: `x => ['A', 'B', 'C', ...][x]`

  A function that determines coordinate label by `x` value of a vertex.

- `coordY` `<Function>` - Default: `y => height - y`

  A function that determines coordinate label by `y` value of a vertex.

#### Behavior Props

- `fuzzyStonePlacement` `<boolean>` - Default: `false`

  When set to `true`, stones are rendered slightly off-grid.

- `animateStonePlacement` `<boolean>` - Default: `false`

  When set to `true`, stones that are added to the board will slide into place,
  adjusting nearby stones if necessary. Only works if `fuzzyStonePlacement` is
  set to `true`. Only triggers animation if `signMap` prop updates with a new
  object.

  <!-- board: fuzzy -->

- `animationDuration` `<number>` - Default: `200`

  How long the stone placement animation lasts, in milliseconds. If you change
  it, change the `transition` of `.shudan-animate .shudan-stone` in your CSS
  (`.2s` in `goban.css`) to match.

- `stoneVariationCounts` `<Object>` - Default: `{}`

  The number of stone image variations per color, for example
  `{1: 12, [-1]: 7}`. Missing or invalid counts default to five. See
  [Styling](#styling).

#### Map Props

Shudan redraws a vertex when its entry's values change, whether the entry was
replaced or edited in place. Replacing entries, and passing new maps, is still
the better habit: `animateStonePlacement` only reacts to a new `signMap`, and
memoized components in your own app won't re-render for an edit in place.

- `signMap` `<Map<integer>>`

  A [`map`](#board-representation) consisting of `-1` (white stone), `0` (empty
  field), or `1` (black stone), representing the stone arrangement on the board.

- `markerMap` `<Map<null | Object>>`

  A [`map`](#board-representation) consisting of objects of the following
  structure:

  ```js
  {
    type?: <string> | null,
    label?: <string> | null
    tooltip?: <string> | null
  }
  ```

  If `tooltip` is not given, the string specified in `label` is shown as tooltip
  if it isn't fully visible on the board: for types other than `'label'` (which
  don't draw it) and for labels too long to fit on the vertex. Shudan provides
  styles for the following types:

  - `'circle'`
  - `'cross'`
  - `'triangle'`
  - `'square'`
  - `'point'`
  - `'loader'`
  - `'label'`

  <!-- board: markers -->

- `paintMap` `<Map<number>>`

  A [`map`](#board-representation) consisting of numbers between `-1` and `1`
  inclusive that will paint the corresponding vertices accordingly. `1` will
  paint the vertex black, `0` will not paint the vertex, while `-1` will paint
  the vertex white. Values in between paint more faintly.

  <!-- board: paint-map -->

- `ghostStoneMap` `<Map<null | Object>>`

  A [`map`](#board-representation) consisting of objects of the following
  structure:

  ```js
  {
    sign: <integer>,
    type?: <string> | null,
    faint?: <boolean> | null
  }
  ```

  `sign` can be `-1` (white stone), `0` (empty field), or `1` (black stone).
  Shudan provides styles for the following types:

  - `'good'`
  - `'interesting'`
  - `'doubtful'`
  - `'bad'`

  <!-- board: ghost-stones -->

- `heatMap` `<Map<null | Object>>`

  A [`map`](#board-representation) consisting of objects of the following form:

  ```js
  {
    strength: <integer>,
    text?: <string> | null
  }
  ```

  Shudan provides styles for `strength` between `0` and `9`.

  <!-- board: heat-map -->

#### Vertex Specific Props

- `selectedVertices` `<Vertex[]>` - Default: `[]`

  An array of [vertices](#vertex-representation) which should be in a selected
  state.

- `dimmedVertices` `<Vertex[]>` - Default: `[]`

  An array of [vertices](#vertex-representation) which should be dimmed.

- `lines` `<Object[]>` - Default: `[]`

  An array of objects of the following form:

  ```js
  {
    v1: <Vertex>,
    v2: <Vertex>,
    type: <string>
  }
  ```

  Shudan provides default styles for `'line'` and `'arrow'` types.

  <!-- board: lines -->

- `previewStone` `<Object | null>` - Default: `null`

  A stone previewing a move, of the following form:

  ```js
  {
    vertex: <Vertex>,
    sign: <integer> // 1 (black) or -1 (white)
  }
  ```

  It's drawn as a smaller, translucent version of the stone that would be
  placed, so it follows your stone images. It only shows on an empty vertex in
  the visible range, and doesn't take pointer events, so clicks reach the vertex
  below. A hover preview, for example:

  ```js
  <Goban
    previewStone={hover && { vertex: hover, sign: player }}
    onVertexMouseEnter={(evt, vertex) => setHover(vertex)}
    onVertexMouseLeave={() => setHover(null)}
  />
  ```

  <!-- board: preview-stone -->

  Adjust its look with the CSS variables `--shudan-preview-stone-scale` (default
  `.9`) and `--shudan-preview-stone-opacity` (default `.5`) on `.shudan-goban`,
  or style `.shudan-preview .shudan-stone-image`.

#### Event Props

- `onVertexClick` `<Function>`
- `onVertexMouseUp` `<Function>`
- `onVertexMouseDown` `<Function>`
- `onVertexMouseMove` `<Function>`
- `onVertexMouseEnter` `<Function>`
- `onVertexMouseLeave` `<Function>`
- `onVertexPointerUp` `<Function>`
- `onVertexPointerDown` `<Function>`
- `onVertexPointerMove` `<Function>`
- `onVertexPointerEnter` `<Function>`
- `onVertexPointerLeave` `<Function>`

These functions will be called when the corresponding event is emitted on a
vertex. It will be called with two arguments:

1. `evt` - The original event
2. `vertex` [`<Vertex>`](#vertex-representation)

### `BoundedGoban` Component

Supports all props of `Goban`, but instead of `vertexSize`, you have to specify
`maxWidth` and `maxHeight` to control the size of the board. The board is the
largest one that fits within them.

The element always has the size of the board: `BoundedGoban` gives it a `width`
and `height` of `max-content`, so a flex or grid container doesn't stretch it,
and still aligns it.

#### Board Props

- `maxWidth` `<number>`

  The maximum width in pixels of the Goban.

- `maxHeight` `<number>`

  The maximum height in pixels of the Goban.

- `maxVertexSize` `<number>` - Default: `Infinity`

  The maximum `vertexSize`.

#### Event Props

- `onResized` `<Function>`

  This function will be called when the component has finished resizing.

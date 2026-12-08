---
title: Shudan 1.9.0
release: v1.9.0
summary:
  Preview stones, board updates that take about a fifth of the time, a
  BoundedGoban that fills its bounds, boundary grid lines, Preact 11 support and
  a much smaller package.
---

This release adds preview stones and boundary grid lines, makes board updates
four to five times faster, and fixes a number of old bugs, among them how
`BoundedGoban` sizes itself. It works with Preact 10 and 11, and with React 18
or later. No props were removed, but a few things behave differently: see
[Upgrading](#upgrading).

## Preview stones

The new [`previewStone`](/docs/1.9.0/#previewstone) prop draws the stone that a
move would place, as a smaller, translucent version of it. Hover over the board,
then click to play:

{% board "preview-stone", "A hover preview. This board only previews legal moves." %}

```js
<Goban
  previewStone={hover && { vertex: hover, sign: player }}
  onVertexMouseEnter={(evt, vertex) => setHover(vertex)}
  onVertexMouseLeave={() => setHover(null)}
/>
```

The preview uses the same stone images as a placed stone, so stone themes apply
to it as well. It is a single element over the board: moving it doesn't
re-render any vertices, and clicks reach the vertex underneath. It shows on any
empty vertex in the visible range; whether the move is legal is for your app to
decide. The CSS variables `--shudan-preview-stone-scale` and
`--shudan-preview-stone-opacity` adjust how it looks.

Ghost stones are unchanged. Their small dots are still the right thing for hints
at several points, and a preview can be on the board at the same time.

## Faster updates

Until now, every render of the board re-rendered all of its vertices (361 on a
19x19 board) and attached all eleven event listeners to each one, whether or not
the app handled those events. A vertex now re-renders only when something it
draws has changed, and listens only for the events that have a handler.

JavaScript time per update on a 19x19 board with 150 stones, in Electron 45
(medians of 12 samples):

| Update                             | 1.8.0   | With this change |
| ---------------------------------- | ------- | ---------------- |
| Toggle `busy`                      | 3.48 ms | 0.68 ms          |
| All heat map cells replaced        | 3.68 ms | 0.85 ms          |
| One heat map cell changed          | 3.55 ms | 0.68 ms          |
| Ghost stone moving (hover)         | 3.55 ms | 0.75 ms          |
| 80 dimmed and 40 selected vertices | 5.66 ms | 1.01 ms          |

Maps whose entries are edited in place still redraw, as they did in 1.8.0.
Replacing entries remains the better habit, because `animateStonePlacement` and
memoized components in your own app rely on new objects.

## Ghost stones sit on the grid

Since 1.8.0, ghost stones were drawn 0.5 to 1px to the right of and below the
line crossings. On small boards that is easy to see, because the lines show
through the dots. They are centered now. Drag the slider to compare:

{% compare "ghost-before.webp", "ghost-after.webp", "Ghost stones at a vertex size of 20, enlarged.", 420 %}

## BoundedGoban fills its bounds

`BoundedGoban` used to measure the board once at a vertex size of 1px and scale
up from there. That left the board about 10% smaller than the space it was
given, and much smaller with a theme whose border is set in pixels. It now
settles on the largest size that fits. The dashed outline is the 300px box the
board may fill:

{% compare "bounded-before.webp", "bounded-after.webp", "A 19x19 BoundedGoban with a maxWidth and maxHeight of 300.", 324 %}

It also keeps its own size inside a flex or grid container, which used to
stretch it and leave the board at a vertex size of 1. It no longer stays hidden
when it is mounted inside `display: none`, and `maxVertexSize` no longer stops
it from shrinking.

## Boundary grid lines

Grid lines on the real edges of the board now carry the class `shudan-boundary`.
On a partial board, a theme can use it to tell the real edges from the cut ones:

{% board "boundary", "The right and bottom edges are the board's own. The left and top are cut." %}

```css
.shudan-gridline.shudan-boundary {
  stroke: var(--shudan-board-foreground-color);
  stroke-width: 1px;
}
```

## Also in this release

- A marker's `label` is shown as a tooltip only when it isn't fully visible on
  the board: on marker types other than `label`, which don't draw it, and on
  labels too long for their vertex. A short label like "5" no longer pops up a
  tooltip that repeats it.
- Preact 11 is supported. The peer range is `10.x || 11.x`.
- The docs cover React 18 or later with webpack, Vite and esbuild, and with
  TypeScript. Markers no longer make React warn on every render.
- The type definitions resolve under `node16` and `nodenext` module resolution.
  Before, every type silently became `any` there.
- Marker, ghost stone and line types accept any string, and label and heat map
  text may be numbers.
- The board has its own stacking context, so its internal z-indexes don't paint
  over popovers of the page around it.
- A `label` marker without a string label no longer crashes the board.
- The docs for `paintMap` had black and white swapped.
- The package is 20 files and 215 kB packed, down from 27 files and 763 kB in
  1.8.0. It ships `src`, `css` and `docs`, and no longer the screenshot, the
  demo and the repository's workflow files.

## Upgrading

- Code that reads a label back through the `title` attribute has to read the
  marker's text instead. A `tooltip` given explicitly is still used as it is.
- The peer range no longer lists Preact 8. It never worked there, because Shudan
  uses hooks.
- If you use your own stylesheet instead of `css/goban.css`, markers now need
  `vector-effect: non-scaling-stroke` from it. It used to be an attribute.

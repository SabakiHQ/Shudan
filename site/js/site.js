// Live boards for the landing page and the docs. An element with a
// `data-board` attribute gets the preset of that name.

import { h, render, Fragment } from "preact";
import { useEffect, useState } from "preact/hooks";
import Board from "@sabaki/go-board";
import { BoundedGoban } from "../../src/main.js";
import * as sample from "../../demo/data.js";

// The position from "Board Representation" in the docs
const example = [
  [0, 0, 1, 0, -1, -1, 1, 0, 0],
  [1, 0, 1, -1, -1, 1, 1, 1, 0],
  [0, 0, 1, -1, 0, 1, -1, -1, 0],
  [1, 1, 1, -1, -1, -1, 1, -1, 0],
  [1, -1, 1, 1, -1, 1, 1, 1, 0],
  [-1, -1, -1, -1, -1, 1, 0, 0, 0],
  [0, -1, -1, 0, -1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0, -1, -1, -1, 1],
  [0, 0, 0, 0, 0, 0, 0, -1, 0],
];

const opening = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 1, 0, 0, 0, -1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, -1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 0, 0, -1, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const filled = (width, height, value) =>
  [...Array(height)].map((_, y) =>
    [...Array(width)].map((_, x) =>
      typeof value === "function" ? value(x, y) : value,
    ),
  );

const markerTypes = [
  "circle",
  "cross",
  "triangle",
  "square",
  "point",
  "loader",
  "label",
];
const ghostTypes = [null, "good", "interesting", "doubtful", "bad"];

const presets = {
  hero: {
    signMap: sample.signMap,
    play: true,
    size: 560,
    props: { fuzzyStonePlacement: true, animateStonePlacement: true },
  },

  "sign-map": {
    signMap: example,
    props: { showCoordinates: true },
  },

  markers: {
    caption:
      "Circle, cross, triangle, square, point, loader and label, on an empty point and on each color.",
    signMap: filled(7, 3, (x, y) => [0, 1, -1][y]),
    props: {
      markerMap: filled(7, 3, (x) =>
        markerTypes[x] === "label"
          ? { type: "label", label: "A" }
          : { type: markerTypes[x] },
      ),
    },
  },

  "ghost-stones": {
    caption:
      "No type, good, interesting, doubtful and bad. The lower two rows are faint.",
    signMap: filled(5, 4, 0),
    props: {
      ghostStoneMap: filled(5, 4, (x, y) => ({
        sign: y % 2 === 0 ? 1 : -1,
        type: ghostTypes[x],
        faint: y > 1,
      })),
    },
  },

  "heat-map": {
    caption: "Strengths 0 to 9, each with its number as text.",
    signMap: filled(5, 2, 0),
    props: {
      heatMap: filled(5, 2, (x, y) => ({
        strength: y * 5 + x,
        text: String(y * 5 + x),
      })),
    },
  },

  "paint-map": {
    signMap: sample.signMap,
    props: { paintMap: sample.paintMap, rangeX: [8, 18], rangeY: [9, 18] },
  },

  lines: {
    signMap: example,
    props: {
      markerMap: filled(9, 9, (x, y) =>
        x === 4 && y === 2
          ? { type: "label", label: "A" }
          : x === 6 && y === 5
            ? { type: "label", label: "B" }
            : x === 2 && y === 4
              ? { type: "triangle" }
              : x === 4 && y === 5
                ? { type: "circle" }
                : null,
      ),
      lines: [
        { type: "arrow", v1: [8, 0], v2: [4, 2] },
        { type: "line", v1: [3, 7], v2: [7, 5] },
      ],
    },
  },

  "preview-stone": {
    caption: "Hover over the board, then click to play.",
    signMap: example,
    play: true,
  },

  fuzzy: {
    caption: "Click to play a stone.",
    signMap: opening,
    play: true,
    props: { fuzzyStonePlacement: true, animateStonePlacement: true },
  },

  partial: {
    caption: "rangeX is [8, 18] and rangeY is [12, 18] on a 19x19 board.",
    signMap: sample.signMap,
    props: { showCoordinates: true, rangeX: [8, 18], rangeY: [12, 18] },
  },

  theme: {
    signMap: sample.signMap,
    props: { class: "theme-slate", rangeX: [8, 18], rangeY: [9, 18] },
  },
};

function Figure({ preset, element }) {
  let [width, setWidth] = useState(0);
  let [hover, setHover] = useState(null);
  let [{ board, player }, setPosition] = useState(() => ({
    board: new Board(preset.signMap.map((row) => [...row])),
    player: 1,
  }));

  useEffect(() => {
    let observer = new ResizeObserver(() => setWidth(element.clientWidth));

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  if (width === 0) return null;

  let legal = (vertex) => {
    let move = board.analyzeMove(player, vertex);
    return !move.overwrite && !move.suicide && !move.ko;
  };

  let size = Math.min(width, preset.size ?? 360);

  let caption =
    element.tagName === "FIGURE" &&
    preset.caption &&
    h("figcaption", null, preset.caption);

  return h(
    Fragment,
    null,
    h(BoundedGoban, {
      maxWidth: size,
      maxHeight: size,
      maxVertexSize: 40,
      signMap: board.signMap,
      ...preset.props,

      ...(preset.play && {
        previewStone:
          hover != null && legal(hover)
            ? { vertex: hover, sign: player }
            : null,
        innerProps: { onMouseLeave: () => setHover(null) },
        onVertexMouseEnter: (evt, vertex) => setHover(vertex),
        onVertexMouseLeave: () => setHover(null),
        onVertexClick: (evt, vertex) => {
          if (!legal(vertex)) return;

          setPosition({
            board: board.makeMove(player, vertex),
            player: -player,
          });
        },
      }),
    }),
    caption,
  );
}

for (let element of document.querySelectorAll("[data-board]")) {
  let preset = presets[element.dataset.board];

  if (preset == null) element.hidden = true;
  else render(h(Figure, { preset, element }), element);
}

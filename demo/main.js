import { h, render } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Board from "@sabaki/go-board";
import { BoundedGoban } from "../src/main.js";
import * as sample from "./data.js";

const letters = "ABCDEFGHJKLMNOPQRSTUVWXYZ";

const boards = [
  ["sample", "Sample game"],
  ["19", "19x19"],
  ["13", "13x13"],
  ["9", "9x9"],
];

const themes = [
  ["default", "Default"],
  ["slate", "Slate"],
  ["paper", "Paper"],
];

const groups = [
  [
    "Display",
    [
      ["showCoordinates", "Coordinates"],
      ["alternateCoordinates", "Chinese coordinates"],
      ["fuzzyStonePlacement", "Fuzzy stone placement"],
      ["animateStonePlacement", "Animate stone placement"],
      ["partial", "Partial board"],
      ["busy", "Busy"],
    ],
  ],
  [
    "Overlays",
    [
      ["previewStone", "Preview stone on hover"],
      ["markerMap", "Markers"],
      ["ghostStoneMap", "Ghost stones"],
      ["paintMap", "Paint map"],
      ["heatMap", "Heat map"],
      ["lines", "Lines and arrows"],
      ["selectedVertices", "Selected vertices"],
      ["dimmedVertices", "Dimmed stones"],
    ],
  ],
];

const themeCss = {
  slate: `.shudan-goban {
  --shudan-board-border-color: #1f2a33;
  --shudan-board-background-color: #33434f;
  --shudan-board-foreground-color: #c9d6df;
}

.shudan-goban-image {
  background-image: none;
}`,
  paper: `.shudan-goban {
  --shudan-board-border-color: #cbbfb0;
  --shudan-board-background-color: #f4eadf;
  --shudan-board-foreground-color: #383226;
}

.shudan-goban-image {
  background-image: none;
}`,
};

const start = (kind) => ({
  board:
    kind === "sample" ? new Board(sample.signMap) : Board.fromDimensions(+kind),
  player: 1,
  last: null,
});

const crop = (map, board) =>
  map.slice(0, board.height).map((row) => row.slice(0, board.width));

const literal = (value) =>
  JSON.stringify(value)
    .replace(/"(\w+)":/g, "$1: ")
    .replace(/,/g, ", ")
    .replace(/\{/g, "{ ")
    .replace(/\}/g, " }");

function overlays(options, board) {
  let inside = ([x, y]) => x < board.width && y < board.height;

  return {
    markerMap: options.markerMap ? crop(sample.markerMap, board) : null,
    ghostStoneMap: options.ghostStoneMap
      ? crop(sample.ghostStoneMap, board)
      : null,
    paintMap: options.paintMap ? crop(sample.paintMap, board) : null,
    heatMap: options.heatMap ? crop(sample.heatMap, board) : null,
    lines: options.lines
      ? sample.lines.filter(({ v1, v2 }) => inside(v1) && inside(v2))
      : [],
    selectedVertices: options.selectedVertices
      ? sample.selectedVertices.filter(inside)
      : [],
    dimmedVertices: options.dimmedVertices
      ? sample.dimmedVertices.filter(inside)
      : [],
  };
}

const ranges = (options, board) =>
  options.partial
    ? {
        rangeX: [Math.max(0, board.width - 11), board.width - 1],
        rangeY: [Math.max(0, board.height - 7), board.height - 1],
      }
    : {};

// The JSX for the board as currently configured
function snippet(options, board, size) {
  let { rangeX, rangeY } = ranges(options, board);
  let { lines, selectedVertices, dimmedVertices } = overlays(options, board);
  let list = (name, items) =>
    items.length > 0 && [
      `  ${name}={[`,
      ...items.map((item) => `    ${literal(item)},`),
      "  ]}",
    ];

  return [
    "<BoundedGoban",
    `  maxWidth={${size}}`,
    `  maxHeight={${size}}`,
    "  signMap={signMap}",
    options.showCoordinates && "  showCoordinates",
    options.showCoordinates &&
      options.alternateCoordinates && [
        "  coordX={(x) => chineseNumerals[x]}",
        "  coordY={(y) => y + 1}",
      ],
    options.fuzzyStonePlacement && "  fuzzyStonePlacement",
    options.animateStonePlacement && "  animateStonePlacement",
    rangeX && `  rangeX={${literal(rangeX)}}`,
    rangeY && `  rangeY={${literal(rangeY)}}`,
    options.busy && "  busy",
    options.markerMap && "  markerMap={markerMap}",
    options.ghostStoneMap && "  ghostStoneMap={ghostStoneMap}",
    options.paintMap && "  paintMap={paintMap}",
    options.heatMap && "  heatMap={heatMap}",
    list("lines", lines),
    list("selectedVertices", selectedVertices),
    list("dimmedVertices", dimmedVertices),
    options.previewStone && [
      "  previewStone={hover && { vertex: hover, sign: player }}",
      "  onVertexMouseEnter={(evt, vertex) => setHover(vertex)}",
      "  onVertexMouseLeave={() => setHover(null)}",
    ],
    "  onVertexClick={(evt, vertex) => play(vertex)}",
    "/>",
  ]
    .flat(2)
    .filter(Boolean)
    .join("\n");
}

function stylesheet(options) {
  return [
    themeCss[options.theme],
    options.showCoordinates &&
      options.alternateCoordinates &&
      `.shudan-coordx span {
  font-size: 0.45em;
}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// Width of the element and height of the window, to size the board with
function useRoom(ref) {
  let [room, setRoom] = useState({ width: 0, height: window.innerHeight });

  useEffect(() => {
    let measure = () =>
      setRoom({
        width: Math.floor(ref.current.clientWidth),
        height: window.innerHeight,
      });
    let observer = new ResizeObserver(measure);

    observer.observe(ref.current);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return room;
}

const Choice = ({ legend, name, options, value, onChange }) =>
  h(
    "fieldset",
    { class: "pg-choice" },
    h("legend", null, legend),
    h(
      "div",
      null,
      options.map(([key, text]) =>
        h(
          "label",
          { key },
          h("input", {
            type: "radio",
            name,
            checked: key === value,
            onChange: () => onChange(key),
          }),
          h("span", null, text),
        ),
      ),
    ),
  );

const Code = ({ title, text }) => {
  let [copied, setCopied] = useState(false);

  let copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return h(
    "section",
    { class: "pg-code" },
    h(
      "header",
      null,
      h("h2", null, title),
      h(
        "button",
        { type: "button", onClick: copy },
        copied ? "Copied" : "Copy",
      ),
    ),
    h("pre", null, h("code", null, text)),
  );
};

function Playground() {
  let [kind, setKind] = useState("sample");
  let [history, setHistory] = useState(() => [start("sample")]);
  let [hover, setHover] = useState(null);
  let [options, setOptions] = useState({
    theme: "default",
    showCoordinates: true,
    alternateCoordinates: false,
    fuzzyStonePlacement: true,
    animateStonePlacement: true,
    partial: false,
    busy: false,
    previewStone: true,
    markerMap: false,
    ghostStoneMap: false,
    paintMap: false,
    heatMap: false,
    lines: false,
    selectedVertices: false,
    dimmedVertices: false,
  });

  let stage = useRef(null);
  let room = useRoom(stage);
  // Leave room for the page around the board on short windows
  let size = Math.max(280, Math.min(room.width, room.height - 280));

  let { board, player, last } = history[history.length - 1];
  let set = (key) => (value) => setOptions((o) => ({ ...o, [key]: value }));

  let problem = (vertex) => {
    let move = board.analyzeMove(player, vertex);

    return move.overwrite
      ? "occupied"
      : move.suicide
        ? "suicide"
        : move.ko
          ? "ko, play elsewhere first"
          : null;
  };

  let play = (vertex) => {
    if (problem(vertex) != null) return;

    setHistory((moves) => [
      ...moves,
      { board: board.makeMove(player, vertex), player: -player, last: vertex },
    ]);
  };

  let restart = (next) => {
    setKind(next);
    setHistory([start(next)]);
    setHover(null);
  };

  let { markerMap, ...rest } = overlays(options, board);

  if (markerMap == null && last != null) {
    markerMap = board.signMap.map((row, y) =>
      row.map((_, x) =>
        x === last[0] && y === last[1] ? { type: "point" } : null,
      ),
    );
  }

  let css = stylesheet(options);

  return h(
    "div",
    { class: `pg pg-theme-${options.theme}` },

    h(
      "div",
      {
        class: options.alternateCoordinates
          ? "pg-stage pg-chinese"
          : "pg-stage",
        ref: stage,
        onMouseLeave: () => setHover(null),
      },

      room.width > 0 &&
        h(BoundedGoban, {
          maxWidth: size,
          maxHeight: size,
          innerProps: { onContextMenu: (evt) => evt.preventDefault() },

          signMap: board.signMap,
          busy: options.busy,
          showCoordinates: options.showCoordinates,
          coordX: options.alternateCoordinates
            ? (x) => sample.chineseCoord[x]
            : undefined,
          coordY: options.alternateCoordinates ? (y) => y + 1 : undefined,
          fuzzyStonePlacement: options.fuzzyStonePlacement,
          animateStonePlacement: options.animateStonePlacement,
          ...ranges(options, board),

          markerMap,
          ...rest,
          previewStone:
            options.previewStone && hover != null && problem(hover) == null
              ? { vertex: hover, sign: player }
              : null,

          onVertexMouseEnter: (evt, vertex) => setHover(vertex),
          onVertexMouseLeave: () => setHover(null),
          onVertexClick: (evt, vertex) => play(vertex),
        }),
    ),

    h(
      "form",
      { class: "pg-panel", onSubmit: (evt) => evt.preventDefault() },

      h(
        "div",
        { class: "pg-status" },
        h(
          "p",
          { class: "pg-turn" },
          h("span", { class: `pg-stone pg-sign_${player}` }),
          player > 0 ? "Black to play" : "White to play",
        ),
        h(
          "p",
          { class: "pg-readout" },
          hover != null
            ? [
                h("b", null, letters[hover[0]] + (board.height - hover[1])),
                ": ",
                problem(hover) ?? "click to play",
              ]
            : `Captures: black ${board.getCaptures(1)}, white ${board.getCaptures(-1)}`,
        ),
        h(
          "p",
          { class: "pg-actions" },
          h(
            "button",
            {
              type: "button",
              disabled: history.length < 2,
              onClick: () => setHistory((moves) => moves.slice(0, -1)),
            },
            "Undo",
          ),
          h(
            "button",
            {
              type: "button",
              disabled: history.length < 2,
              onClick: () => restart(kind),
            },
            "Reset",
          ),
        ),
      ),

      h(Choice, {
        legend: "Board",
        name: "board",
        options: boards,
        value: kind,
        onChange: restart,
      }),

      groups.map(([legend, items]) =>
        h(
          "fieldset",
          { key: legend, class: "pg-checks" },
          h("legend", null, legend),
          items.map(([key, text]) =>
            h(
              "label",
              { key },
              h("input", {
                type: "checkbox",
                checked: options[key],
                onChange: (evt) => set(key)(evt.currentTarget.checked),
              }),
              h("span", null, text),
            ),
          ),
        ),
      ),

      h(Choice, {
        legend: "Theme",
        name: "theme",
        options: themes,
        value: options.theme,
        onChange: set("theme"),
      }),
    ),

    h(
      "div",
      { class: "pg-codes" },
      h(Code, { title: "JSX", text: snippet(options, board, size) }),
      css !== "" && h(Code, { title: "CSS", text: css }),
    ),
  );
}

render(h(Playground), document.getElementById("root"));

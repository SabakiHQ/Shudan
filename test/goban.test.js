import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent } from "@testing-library/preact";
import { createElement as h } from "preact";

import { Goban } from "../src/main.js";
import Vertex from "../src/Vertex.js";
import {
  board,
  renderGoban,
  seedRandom,
  count,
  countVertexClass,
  indicesFor,
  renderedAxis,
  vertex,
} from "./support.js";

describe("Goban: geometry", () => {
  it("renders the right vertex count and size class for common boards", () => {
    for (const size of [9, 13, 19]) {
      const c = renderGoban({ signMap: board(size, size) });
      expect(count(c, ".shudan-vertex")).toBe(size * size);
      expect(c.querySelector(`.shudan-board-${size}x${size}`)).toBeTruthy();
      const goban = c.querySelector(".shudan-goban");
      expect(goban.getAttribute("data-shudan-board-width")).toBe(String(size));
      expect(goban.getAttribute("data-shudan-board-height")).toBe(String(size));
    }
  });

  it("crops to rangeX/rangeY on the correct inclusive boundaries", () => {
    const c = renderGoban({
      signMap: board(19, 19),
      rangeX: [3, 7],
      rangeY: [2, 5],
    });

    // 5 columns (3..7) x 4 rows (2..5).
    expect(count(c, ".shudan-vertex")).toBe(5 * 4);
    expect([...renderedAxis(c, "x")].sort((a, b) => a - b)).toEqual([
      3, 4, 5, 6, 7,
    ]);
    expect([...renderedAxis(c, "y")].sort((a, b) => a - b)).toEqual([
      2, 3, 4, 5,
    ]);
  });
});

describe("Goban: degenerate inputs", () => {
  it("renders an empty board with no vertices", () => {
    const c = renderGoban();
    expect(count(c, ".shudan-vertex")).toBe(0);
    expect(c.querySelector(".shudan-board-0x0")).toBeTruthy();
  });

  it("treats rows-without-columns as width 0", () => {
    const c = renderGoban({ signMap: [[], [], []] });
    expect(count(c, ".shudan-vertex")).toBe(0);
    expect(c.querySelector(".shudan-board-0x3")).toBeTruthy();
    expect(
      c.querySelector(".shudan-goban").getAttribute("data-shudan-board-height"),
    ).toBe("3");
  });
});

describe("Goban: prop -> class wiring (representative)", () => {
  // One board exercising several maps at once -- a contract check that the
  // wiring holds, not an exhaustive per-prop sweep.
  it("maps signMap / markers / heat / selected / dimmed to their classes", () => {
    const c = renderGoban({
      signMap: [
        [1, -1, 0],
        [0, 1, 0],
        [-1, 0, 1],
      ],
      markerMap: [
        [{ type: "circle" }, { type: "label", label: "Q" }, null],
        [null, null, null],
        [null, null, null],
      ],
      heatMap: [
        [null, null, null],
        [null, { strength: 7, text: "hot" }, null],
        [null, null, null],
      ],
      selectedVertices: [[0, 0]],
      dimmedVertices: [[2, 2]],
    });

    expect(countVertexClass(c, "shudan-sign_1")).toBe(3);
    expect(countVertexClass(c, "shudan-sign_-1")).toBe(2);
    expect(count(c, ".shudan-marker_circle")).toBe(1);
    expect(count(c, ".shudan-marker_label")).toBe(1);
    expect(c.textContent).toContain("Q");
    expect(countVertexClass(c, "shudan-heat_7")).toBe(1);
    expect(c.textContent).toContain("hot");
    expect(countVertexClass(c, "shudan-selected")).toBe(1);
    expect(countVertexClass(c, "shudan-dimmed")).toBe(1);
  });

  it("renders coordinates and line/arrow markup on request", () => {
    const coords = renderGoban({ signMap: board(5, 5), showCoordinates: true });
    expect(coords.querySelector(".shudan-coordinates")).toBeTruthy();
    expect(count(coords, ".shudan-coordx")).toBe(2);
    expect(count(coords, ".shudan-coordy")).toBe(2);
    expect(coords.textContent).toContain("A");
    expect(coords.textContent).toContain("E");

    const lines = renderGoban({
      signMap: board(5, 5),
      lines: [
        { v1: [0, 0], v2: [4, 4], type: "line" },
        { v1: [4, 0], v2: [0, 4], type: "arrow" },
      ],
    });
    expect(count(lines, ".shudan-line")).toBe(1);
    expect(count(lines, ".shudan-arrow")).toBe(1);
  });
});

// Shudan#35: a label used to be repeated as a native tooltip on every
// labelled vertex, even when it was fully visible ("5" over a "5"). Now the
// label is a tooltip only when it isn't fully visible: on markers that don't
// draw it, or when it's cut off, which is measured while the pointer is on the
// vertex. jsdom does no layout, so these tests model a label box 4 characters
// wide (longer labels overflow it), and rest() stands in for a pointer resting
// on a vertex (`:hover`), which jsdom doesn't track.
describe("Goban: label tooltips (Shudan#35)", () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", {
      configurable: true,
      get() {
        return this.textContent.length * 5;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => 20,
    });
  });

  afterEach(() => {
    delete HTMLElement.prototype.scrollWidth;
    delete HTMLElement.prototype.clientWidth;
  });

  const markers = (entries) => {
    const map = board(3, 3, null);
    for (const [x, y, marker] of entries) map[y][x] = marker;
    return map;
  };

  const title = (container, x, y) =>
    vertex(container, x, y).getAttribute("title");

  const hover = (container, x, y) => {
    fireEvent.mouseEnter(vertex(container, x, y));
    return title(container, x, y);
  };

  const rest = (container, x, y) => {
    const el = vertex(container, x, y);
    el.matches = (selector) =>
      selector === ":hover" || Element.prototype.matches.call(el, selector);
  };

  const renderMarkers = (entries, props = {}) =>
    render(
      h(Goban, { signMap: board(3, 3), markerMap: markers(entries), ...props }),
    );

  it("gives a label that fits no tooltip", () => {
    const { container: c } = renderMarkers([
      [0, 0, { type: "label", label: "5" }],
    ]);

    expect(title(c, 0, 0)).toBeNull();
    expect(hover(c, 0, 0)).toBeNull();
  });

  it("shows a cut-off label as a tooltip once the pointer is on it", () => {
    const { container: c } = renderMarkers([
      [1, 1, { type: "label", label: "Ko threat" }],
    ]);

    expect(title(c, 1, 1)).toBeNull();
    expect(hover(c, 1, 1)).toBe("Ko threat");
  });

  it("shows the label of a marker that doesn't draw it", () => {
    const { container: c } = renderMarkers([
      [2, 0, { type: "circle", label: "note" }],
    ]);

    expect(title(c, 2, 0)).toBe("note");
  });

  it("keeps the tooltip current while the pointer rests on the vertex", () => {
    const props = (marker) => ({
      signMap: board(3, 3),
      markerMap: markers([[1, 1, marker]]),
    });
    const { container: c, rerender } = render(
      h(Goban, props({ type: "label", label: "Ko threat" })),
    );
    rest(c, 1, 1);
    expect(hover(c, 1, 1)).toBe("Ko threat");

    // The position changes under the pointer, e.g. stepping through moves
    // with the keyboard: no mouseenter, but the tooltip has to follow.
    rerender(h(Goban, props({ type: "label", label: "5" })));
    expect(title(c, 1, 1)).toBeNull();

    rerender(h(Goban, props({ type: "label", label: "ladder" })));
    expect(title(c, 1, 1)).toBe("ladder");

    rerender(h(Goban, props(null)));
    expect(title(c, 1, 1)).toBeNull();
  });

  it("drops a cut-off label's tooltip when it changes away from the pointer", () => {
    const props = (label) => ({
      signMap: board(3, 3),
      markerMap: markers([[1, 1, { type: "label", label }]]),
    });
    const { container: c, rerender } = render(h(Goban, props("Ko threat")));
    expect(hover(c, 1, 1)).toBe("Ko threat");

    rerender(h(Goban, props("ladder")));
    expect(title(c, 1, 1)).toBeNull();
    expect(hover(c, 1, 1)).toBe("ladder");
  });

  it("uses an explicit tooltip as given, without measuring", () => {
    const { container: c } = renderMarkers([
      [0, 0, { type: "label", label: "5", tooltip: "fifth move" }],
      [1, 0, { type: "circle", label: "note", tooltip: "" }],
    ]);

    expect(title(c, 0, 0)).toBe("fifth move");
    expect(hover(c, 0, 0)).toBe("fifth move");
    expect(hover(c, 1, 0)).toBeNull();
  });

  it("still calls onVertexMouseEnter with the vertex", () => {
    const onEnter = vi.fn();
    const { container: c } = renderMarkers(
      [[2, 1, { type: "label", label: "Ko threat" }]],
      { onVertexMouseEnter: onEnter },
    );

    expect(hover(c, 2, 1)).toBe("Ko threat");
    expect(onEnter).toHaveBeenCalledOnce();
    expect(onEnter.mock.calls[0][1]).toEqual([2, 1]);
  });

  it("renders label markers without a string label", () => {
    // The types allow `label` to be missing; a number is common too.
    const { container: c } = renderMarkers([
      [0, 0, { type: "label" }],
      [1, 0, { type: "label", label: null }],
      [2, 0, { type: "label", label: 12 }],
      [0, 1, { type: "label", label: 1234 }],
    ]);

    expect(count(c, ".shudan-marker_label")).toBe(4);
    expect(vertex(c, 2, 0).textContent).toContain("12");
    expect(vertex(c, 0, 1).classList.contains("shudan-smalllabel")).toBe(true);
  });
});

describe("Goban: stone variations (seeded)", () => {
  let restore;
  beforeEach(() => (restore = seedRandom(42)));
  afterEach(() => restore());

  const blackBoard = () => board(19, 19, 1);

  it("assigns varied variation indices in 0..4 by default", () => {
    const c = renderGoban({ signMap: blackBoard() });
    expect(countVertexClass(c, "shudan-sign_1")).toBe(361);

    const indices = indicesFor(c, "shudan-random_");
    expect(indices.length).toBeGreaterThan(0);
    expect(Math.min(...indices)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...indices)).toBeLessThanOrEqual(4);
    expect(
      new Set(indices).size,
      "variations must actually vary",
    ).toBeGreaterThan(1);
  });

  it("expands the range when a theme declares more variations", () => {
    const indices = indicesFor(
      renderGoban({ signMap: blackBoard(), stoneVariationCounts: { 1: 12 } }),
      "shudan-random_",
    );
    expect(Math.max(...indices)).toBeLessThanOrEqual(11);
    // count > 5 must reach indices the default range cannot
    expect(Math.max(...indices)).toBeGreaterThanOrEqual(5);
  });

  it("applies per-color counts independently", () => {
    const white = indicesFor(
      renderGoban({
        signMap: board(19, 19, -1),
        stoneVariationCounts: { "-1": 8 },
      }),
      "shudan-random_",
    );
    expect(Math.max(...white)).toBeLessThanOrEqual(7);
    expect(Math.max(...white)).toBeGreaterThanOrEqual(5);
  });

  it("falls back to the default of 5 for invalid counts", () => {
    for (const bad of [0, -3, 2.5, "nope"]) {
      const indices = indicesFor(
        renderGoban({
          signMap: blackBoard(),
          stoneVariationCounts: { 1: bad },
        }),
        "shudan-random_",
      );
      // invalid count should clamp to the default 5 (indices 0..4)
      expect(Math.max(...indices), `count ${bad}`).toBeLessThanOrEqual(4);
    }
  });
});

describe("Goban: fuzzy placement (seeded)", () => {
  let restore;
  beforeEach(() => (restore = seedRandom(7)));
  afterEach(() => restore());

  it("varies shifts when enabled and applies none when disabled", () => {
    const on = indicesFor(
      renderGoban({ signMap: board(9, 9, 1), fuzzyStonePlacement: true }),
      "shudan-shift_",
    );
    expect(new Set(on).size, "fuzzy should vary shifts").toBeGreaterThan(1);
    expect(Math.max(...on)).toBeGreaterThan(0);

    const off = indicesFor(
      renderGoban({ signMap: board(9, 9, 1), fuzzyStonePlacement: false }),
      "shudan-shift_",
    );
    expect(off.length, "no fuzzy -> no shift classes").toBe(0);
  });
});

describe("Goban: rendering work", () => {
  afterEach(() => vi.restoreAllMocks());

  const labelMap = (label) =>
    board(5, 5, null).map((row, y) =>
      row.map((_, x) => (x === 2 && y === 2 ? { type: "label", label } : null)),
    );

  it("re-renders only the vertices whose rendered props changed", () => {
    const heat = () =>
      board(5, 5, null).map((row) =>
        row.map(() => ({ strength: 3, text: "a" })),
      );
    const props = (label, extra) => ({
      signMap: board(5, 5),
      markerMap: labelMap(label),
      heatMap: heat(),
      ...extra,
    });
    const { rerender } = render(h(Goban, props("A")));
    const renders = vi.spyOn(Vertex.prototype, "render");

    // New but equal objects everywhere, as an app rebuilding its maps would.
    rerender(h(Goban, props("A", { busy: true })));
    expect(renders).not.toHaveBeenCalled();

    rerender(h(Goban, props("B", { busy: true })));
    expect(renders).toHaveBeenCalledOnce();
  });

  it("listens only for the events the app handles", () => {
    const listen = vi.spyOn(EventTarget.prototype, "addEventListener");
    render(
      h(Goban, {
        signMap: board(5, 5),
        markerMap: labelMap("A"),
        onVertexMouseUp: () => {},
      }),
    );
    const added = (type) =>
      listen.mock.calls.filter(([t]) => t === type).length;

    expect(added("mouseup")).toBe(25);
    expect(added("mousemove")).toBe(0);
    expect(added("pointermove")).toBe(0);
    // Only the label, whose tooltip may need measuring.
    expect(added("mouseenter")).toBe(1);
  });

  it("calls the latest handler without re-rendering vertices", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { container: c, rerender } = render(
      h(Goban, { signMap: board(5, 5), onVertexClick: first }),
    );
    const renders = vi.spyOn(Vertex.prototype, "render");

    rerender(h(Goban, { signMap: board(5, 5), onVertexClick: second }));
    fireEvent.click(vertex(c, 3, 1));

    expect(renders).not.toHaveBeenCalled();
    expect(first).not.toHaveBeenCalled();
    expect(second.mock.calls[0][1]).toEqual([3, 1]);
  });
});

// Vertices skip re-rendering when their entries are unchanged. Entries edited
// in place have to count as changed too, as they did when every vertex
// re-rendered: an app may mutate an entry and re-render with the same maps.
describe("Goban: map entries edited in place", () => {
  it("redraws a marker whose label, type or tooltip changed", () => {
    const markerMap = board(3, 3, null);
    markerMap[1][1] = { type: "label", label: "A" };
    const props = { signMap: board(3, 3), markerMap };
    const { container: c, rerender } = render(h(Goban, props));

    markerMap[1][1].label = "B";
    rerender(h(Goban, props));
    expect(vertex(c, 1, 1).querySelector(".shudan-marker").textContent).toBe(
      "B",
    );

    markerMap[1][1].type = "circle";
    rerender(h(Goban, props));
    expect(vertex(c, 1, 1).classList.contains("shudan-marker_circle")).toBe(
      true,
    );
    expect(vertex(c, 1, 1).getAttribute("title")).toBe("B");

    markerMap[1][1].tooltip = "tip";
    rerender(h(Goban, props));
    expect(vertex(c, 1, 1).getAttribute("title")).toBe("tip");
  });

  it("redraws heat and ghost stones edited in place", () => {
    const heatMap = board(3, 3, null);
    const ghostStoneMap = board(3, 3, null);
    heatMap[0][0] = { strength: 1, text: "x" };
    ghostStoneMap[2][2] = { sign: 1 };
    const props = { signMap: board(3, 3), heatMap, ghostStoneMap };
    const { container: c, rerender } = render(h(Goban, props));

    heatMap[0][0].strength = 7;
    heatMap[0][0].text = "y";
    ghostStoneMap[2][2].sign = -1;
    ghostStoneMap[2][2].faint = true;
    rerender(h(Goban, props));

    expect(vertex(c, 0, 0).classList.contains("shudan-heat_7")).toBe(true);
    expect(vertex(c, 0, 0).querySelector(".shudan-heatlabel").textContent).toBe(
      "y",
    );
    expect(vertex(c, 2, 2).classList.contains("shudan-ghost_-1")).toBe(true);
    expect(vertex(c, 2, 2).classList.contains("shudan-ghost_faint")).toBe(true);
  });

  it("redraws numeric cells edited and entries replaced in place", () => {
    const signMap = board(3, 3);
    const paintMap = board(3, 3);
    const markerMap = board(3, 3, null);
    const props = { signMap, paintMap, markerMap };
    const { container: c, rerender } = render(h(Goban, props));

    signMap[1][1] = 1;
    paintMap[0][0] = 1;
    markerMap[2][2] = { type: "circle" };
    rerender(h(Goban, props));

    expect(vertex(c, 1, 1).classList.contains("shudan-sign_1")).toBe(true);
    expect(vertex(c, 0, 0).classList.contains("shudan-paint_1")).toBe(true);
    expect(vertex(c, 2, 2).classList.contains("shudan-marker_circle")).toBe(
      true,
    );
  });
});

describe("Goban: preview stone", () => {
  afterEach(() => vi.restoreAllMocks());

  const preview = (container) => container.querySelector(".shudan-preview");
  const variation = (el) =>
    [...el.classList].find((name) => name.startsWith("shudan-random_"));

  it("draws the stone a move there would place, without taking pointer events", () => {
    const signMap = board(5, 5);
    const { container: c, rerender } = render(
      h(Goban, { signMap, previewStone: { vertex: [3, 1], sign: 1 } }),
    );
    const image = preview(c).querySelector(".shudan-stone-image");

    expect(preview(c).style.left).toBe("3em");
    expect(preview(c).style.top).toBe("1em");
    expect(preview(c).style.pointerEvents).toBe("none");
    expect(image.classList.contains("shudan-sign_1")).toBe(true);

    // Playing the move gives the stone the same image variation.
    const played = signMap.map((row) => row.slice());
    played[1][3] = 1;
    rerender(h(Goban, { signMap: played }));

    expect(preview(c)).toBeNull();
    expect(
      vertex(c, 3, 1)
        .querySelector(".shudan-stone-image")
        .classList.contains(variation(image)),
    ).toBe(true);
  });

  it("is placed relative to a partial board's range", () => {
    const c = renderGoban({
      signMap: board(5, 5),
      rangeX: [2, 4],
      rangeY: [1, 3],
      previewStone: { vertex: [3, 2], sign: -1 },
    });

    expect(preview(c).style.left).toBe("1em");
    expect(preview(c).style.top).toBe("1em");
  });

  it("shows nothing on an occupied or hidden vertex, or without a stone color", () => {
    const signMap = board(5, 5);
    signMap[1][1] = -1;

    for (const previewStone of [
      { vertex: [1, 1], sign: 1 },
      { vertex: [7, 0], sign: 1 },
      { vertex: [2, 2], sign: 0 },
      null,
    ]) {
      expect(preview(renderGoban({ signMap, previewStone }))).toBeNull();
    }

    expect(
      preview(
        renderGoban({
          signMap,
          rangeX: [2, 4],
          previewStone: { vertex: [0, 3], sign: 1 },
        }),
      ),
    ).toBeNull();
  });

  it("moves without re-rendering any vertex", () => {
    const props = (vertex) => ({
      signMap: board(5, 5),
      previewStone: { vertex, sign: 1 },
    });
    const { container: c, rerender } = render(h(Goban, props([0, 0])));
    const renders = vi.spyOn(Vertex.prototype, "render");

    rerender(h(Goban, props([4, 2])));

    expect(renders).not.toHaveBeenCalled();
    expect(preview(c).style.left).toBe("4em");
    expect(preview(c).style.top).toBe("2em");
  });
});

// Grid lines are 1px wide and snap to whole pixels, so at even vertex sizes
// they sit half a pixel off the vertex centers. Translucent things drawn over
// them (ghost stones) use this offset to sit exactly on the lines.
describe("Goban: grid offset", () => {
  const offset = (vertexSize) =>
    renderGoban({ signMap: board(3, 3), vertexSize })
      .querySelector(".shudan-goban")
      .style.getPropertyValue("--shudan-grid-offset");

  it("matches where the grid lines are drawn", () => {
    expect(offset(24)).toBe("-0.5px");
    expect(offset(25)).toBe("0px");
  });
});

// #24: on a partial board the cut edges look like the real ones, so lines on
// the board's actual edge get .shudan-boundary for themes to style.
describe("Goban: grid boundary lines", () => {
  const boundaries = (container, direction) =>
    [...container.querySelectorAll(`.shudan-gridline.shudan-${direction}`)].map(
      (line) => line.classList.contains("shudan-boundary"),
    );

  it("marks the lines on the board's edges", () => {
    const c = renderGoban({ signMap: board(5, 5) });

    expect(boundaries(c, "horizontal")).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
    expect(boundaries(c, "vertical")).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
  });

  it("marks only the real edges of a partial board", () => {
    const c = renderGoban({
      signMap: board(5, 5),
      rangeX: [0, 2],
      rangeY: [1, 4],
    });

    expect(boundaries(c, "vertical")).toEqual([true, false, false]);
    expect(boundaries(c, "horizontal")).toEqual([false, false, false, true]);
  });
});

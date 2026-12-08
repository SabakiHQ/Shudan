import { describe, it, expect, afterEach } from "vitest";
import { createElement as h, render } from "preact";

import { Goban, BoundedGoban } from "../../src/main.js";
import "../../css/goban.css";

const signMap = Array.from({ length: 19 }, () => Array(19).fill(0));

const containers = {
  "a block": {},
  "a flex row": { display: "flex" },
  "a flex column": { display: "flex", flexDirection: "column" },
  "a grid": { display: "grid" },
  "a centering flex row": {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  "a centering grid": { display: "grid", placeItems: "center" },
};

const bounds = [
  [340, 280],
  [340, 620],
  [900, 200],
];

let boxes = [];

function mount(component, props, style = {}) {
  let box = document.createElement("div");
  Object.assign(box.style, { width: "400px", minHeight: "260px" }, style);
  document.body.append(box);
  boxes.push(box);

  render(h(component, { signMap, showCoordinates: true, ...props }), box);
  return box;
}

afterEach(() => {
  for (let box of boxes) {
    render(null, box);
    box.remove();
  }
  boxes = [];
});

// The size a board takes by itself at a vertex size
function naturalSize(vertexSize, props) {
  let box = mount(Goban, { ...props, vertexSize });
  let { width, height } = box.firstChild.getBoundingClientRect();
  return [width, height];
}

// Mounts a BoundedGoban, waits until it has settled, and checks that it is
// the largest board that fits its bounds.
async function fitted([maxWidth, maxHeight], style, props) {
  let box = mount(BoundedGoban, { ...props, maxWidth, maxHeight }, style);
  let element = box.firstChild;

  await expect.poll(() => element.style.visibility).toBe("visible");

  let rect = element.getBoundingClientRect();
  let vertexSize = parseFloat(element.style.fontSize);
  let [nextWidth, nextHeight] = naturalSize(vertexSize + 1, props);

  expect(rect.width).toBeLessThanOrEqual(maxWidth);
  expect(rect.height).toBeLessThanOrEqual(maxHeight);
  expect(nextWidth > maxWidth || nextHeight > maxHeight).toBe(true);

  // The element is the board, not something its container stretched
  expect([rect.width, rect.height]).toEqual(naturalSize(vertexSize, props));

  return { box, rect };
}

describe("BoundedGoban: the largest board that fits, in real layout", () => {
  for (let [name, style] of Object.entries(containers)) {
    for (let max of bounds) {
      it(`in ${name}, within ${max.join("x")}`, async () => {
        let { box, rect } = await fitted(max, style);

        if (name.startsWith("a centering")) {
          let outer = box.getBoundingClientRect();

          expect(
            Math.abs(rect.left - outer.left - (outer.right - rect.right)),
          ).toBeLessThanOrEqual(1);
          expect(
            Math.abs(rect.top - outer.top - (outer.bottom - rect.bottom)),
          ).toBeLessThanOrEqual(1);
        }
      });
    }
  }

  // Most of such a board doesn't scale with the vertex size, which a single
  // measurement can't tell.
  for (let max of [
    [95, 95],
    [200, 120],
    [340, 280],
  ]) {
    it(`with a 20px border, within ${max.join("x")}`, async () => {
      let style = document.createElement("style");
      style.textContent =
        ".thick { box-sizing: border-box; --shudan-board-border-width: 20px; }";
      document.head.append(style);

      try {
        await fitted(max, {}, { class: "thick" });
        await fitted(max, { display: "flex" }, { class: "thick" });
      } finally {
        style.remove();
      }
    });
  }
});

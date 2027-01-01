import { describe, it, expect, afterEach } from "vitest";
import { createElement as h, render } from "preact";

import { Goban } from "../../src/main.js";
import "../../css/goban.css";

const size = 9;
const signMap = Array.from({ length: size }, () => Array(size).fill(0));

// Some fonts are taller than the line height of a label, such as Segoe UI on
// Windows. A smaller line height does the same to any font.
const fonts = {
  "a font that fits the line height": "",
  "a font taller than the line height":
    ".shudan-vertex.shudan-marker_label .shudan-marker { line-height: 1; }",
};

const fitting = ["5", "12", "100", "a\nb"];
const cutOff = ["Ko threat", "a\nb\nc\nd"];

let box, style;

afterEach(() => {
  render(null, box);
  box.remove();
  style.remove();
});

function hoverLabel(label, vertexSize) {
  let markerMap = signMap.map((row) => row.map(() => null));
  markerMap[4][4] = { type: "label", label };
  render(h(Goban, { vertexSize, signMap, markerMap }), box);

  let vertex = box.querySelector('.shudan-vertex[data-x="4"][data-y="4"]');
  vertex.dispatchEvent(new MouseEvent("mouseenter"));

  return {
    title: vertex.getAttribute("title"),
    marker: vertex.querySelector(".shudan-marker"),
  };
}

// Shudan#35
describe("Goban: label tooltips, in real layout", () => {
  for (let [name, css] of Object.entries(fonts)) {
    it(`only on labels that are cut off, with ${name}`, () => {
      box = document.createElement("div");
      style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
      document.body.append(box);

      for (let vertexSize = 16; vertexSize <= 80; vertexSize++) {
        for (let label of fitting) {
          expect(
            hoverLabel(label, vertexSize).title,
            `${JSON.stringify(label)} at ${vertexSize}px`,
          ).toBeNull();
        }

        for (let label of cutOff) {
          expect(hoverLabel(label, vertexSize).title).toBe(label);
        }
      }

      if (css !== "") {
        let { marker } = hoverLabel("5", 57);
        expect(marker.scrollHeight).toBeGreaterThan(marker.clientHeight);
      }
    });
  }
});

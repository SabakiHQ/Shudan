import { describe, it, expect, vi, afterEach } from "vitest";
import { render } from "@testing-library/preact";
import { createElement as h, createRef } from "preact";
import { act } from "preact/test-utils";

import { BoundedGoban } from "../src/main.js";
import { board, renderBounded, count, setBoardModel } from "./support.js";

const goban = (container) => container.querySelector(".shudan-goban");
const fontSize = (container) => goban(container).style.fontSize;
const visibility = (container) => goban(container).style.visibility;

describe("BoundedGoban: renders the underlying board", () => {
  it("passes board dimensions through to the Goban", () => {
    const c = renderBounded({
      signMap: board(5, 5),
      maxWidth: 200,
      maxHeight: 100,
    });

    expect(goban(c).getAttribute("data-shudan-board-width")).toBe("5");
    expect(goban(c).getAttribute("data-shudan-board-height")).toBe("5");
    expect(count(c, ".shudan-vertex")).toBe(25);
  });
});

// support.js models the board as `fixed + units * vertexSize` pixels each way
// (jsdom can't lay out). BoundedGoban should end on the largest vertex size
// whose board fits maxWidth x maxHeight: floor((max - fixed) / units).
describe("BoundedGoban: sizing (modelled layout)", () => {
  it("fits the largest vertex size within the tighter of maxWidth / maxHeight", () => {
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 200,
      maxHeight: 100,
    });

    expect(fontSize(c)).toBe("10px");
    expect(visibility(c)).toBe("visible");
  });

  it("accounts for parts that don't scale, like a px border", () => {
    // Measuring once at vertex size 1 and scaling (the old formula) gives
    // floor(990 / 30) = 33 here, a third of what fits.
    setBoardModel({ fixed: 20 });
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 990,
      maxHeight: 990,
    });

    expect(fontSize(c)).toBe("97px");
  });

  it("finds the largest size when most of a small board doesn't scale", () => {
    // One measurement can't tell the two parts apart: scaling the 50px board
    // at vertex size 1 up to 95px predicts floor(95 / 50) = 1, but 5 fits.
    setBoardModel({ fixed: 40 });
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 95,
      maxHeight: 95,
    });

    expect(fontSize(c)).toBe("5px");
    expect(visibility(c)).toBe("visible");
  });

  it("stays at the size it has when the next one up overflows", () => {
    setBoardModel({ fixed: 40 });
    const onResized = vi.fn();
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 55,
      maxHeight: 55,
      onResized,
    });

    expect(fontSize(c)).toBe("1px");
    expect(visibility(c)).toBe("visible");
    expect(onResized).not.toHaveBeenCalled();
  });

  it("never shrinks below a vertex size of 1", () => {
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 5,
      maxHeight: 5,
    });

    expect(fontSize(c)).toBe("1px");
    expect(visibility(c)).toBe("visible");
  });

  it("honors maxVertexSize as an upper bound", () => {
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 1000,
      maxHeight: 1000,
      maxVertexSize: 3,
    });

    expect(fontSize(c)).toBe("3px");
  });

  it("follows the bounds as they grow and shrink, also below maxVertexSize", () => {
    const props = (max) => ({
      signMap: board(9, 9),
      maxWidth: max,
      maxHeight: max,
      maxVertexSize: 40,
    });
    const { container: c, rerender } = render(h(BoundedGoban, props(200)));
    expect(fontSize(c)).toBe("20px");

    rerender(h(BoundedGoban, props(900)));
    expect(fontSize(c)).toBe("40px");

    // Used to stay at 40px: the scale was applied to the uncapped size.
    rerender(h(BoundedGoban, props(300)));
    expect(fontSize(c)).toBe("30px");

    rerender(h(BoundedGoban, props(55)));
    expect(fontSize(c)).toBe("5px");
  });

  it("calls onResized once the size has settled, and only when it changed", () => {
    const onResized = vi.fn();
    const props = (max) => ({
      signMap: board(9, 9),
      maxWidth: max,
      maxHeight: max,
      onResized,
    });
    const { rerender } = render(h(BoundedGoban, props(200)));
    expect(onResized).toHaveBeenCalledOnce();

    rerender(h(BoundedGoban, props(205)));
    expect(onResized).toHaveBeenCalledOnce();

    rerender(h(BoundedGoban, props(300)));
    expect(onResized).toHaveBeenCalledTimes(2);
  });
});

// A flex or grid container stretches its items, and a stretched board element
// measures as the container, not as the board. An explicit size prevents that
// without touching how the container aligns the element.
describe("BoundedGoban: in a container that stretches its items", () => {
  it("gives the board element an explicit size", () => {
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 200,
      maxHeight: 200,
    });

    expect(goban(c).style.width).toBe("max-content");
    expect(goban(c).style.height).toBe("max-content");
  });

  it("leaves a size given in the style prop alone", () => {
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 200,
      maxHeight: 200,
      style: { width: "50%" },
    });

    expect(goban(c).style.width).toBe("50%");
    expect(goban(c).style.height).toBe("max-content");
  });
});

describe("BoundedGoban: mounting while hidden", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stays hidden until it can measure, then fits (ResizeObserver)", async () => {
    let notify;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback) {
          notify = callback;
        }
        observe() {}
        disconnect() {}
      },
    );

    // Inside `display: none` the board measures 0x0; this used to make the
    // vertex size Infinity, stuck for good.
    setBoardModel({ hidden: true });
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 200,
      maxHeight: 200,
    });
    expect(visibility(c)).toBe("hidden");

    setBoardModel({ hidden: false });
    await act(() => notify());
    expect(fontSize(c)).toBe("20px");
    expect(visibility(c)).toBe("visible");
  });

  it("measures on the next update without ResizeObserver", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    setBoardModel({ hidden: true });
    const props = { signMap: board(9, 9), maxWidth: 200, maxHeight: 200 };
    const { container: c, rerender } = render(h(BoundedGoban, props));
    expect(visibility(c)).toBe("hidden");

    setBoardModel({ hidden: false });
    rerender(h(BoundedGoban, { ...props }));
    expect(fontSize(c)).toBe("20px");
    expect(visibility(c)).toBe("visible");
  });
});

describe("BoundedGoban: props", () => {
  it("renders without a signMap", () => {
    expect(() =>
      renderBounded({ maxWidth: 200, maxHeight: 200 }),
    ).not.toThrow();
  });

  it("passes the board element to an object ref in innerProps", () => {
    const ref = createRef();
    const c = renderBounded({
      signMap: board(9, 9),
      maxWidth: 200,
      maxHeight: 200,
      innerProps: { ref },
    });

    expect(ref.current).toBe(goban(c));
  });

  it("doesn't call a function ref again on every render", () => {
    const ref = vi.fn();
    const props = (busy) => ({
      signMap: board(9, 9),
      maxWidth: 200,
      maxHeight: 200,
      busy,
      innerProps: { ref },
    });
    const { rerender } = render(h(BoundedGoban, props(false)));
    const calls = ref.mock.calls.length;

    rerender(h(BoundedGoban, props(true)));
    expect(ref.mock.calls.length).toBe(calls);
    expect(ref.mock.calls.at(-1)[0]).toBeInstanceOf(HTMLElement);
  });
});

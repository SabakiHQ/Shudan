import { createElement as h, Component } from "preact";
import Goban from "./Goban.js";

const shapeOf = ({ showCoordinates, rangeX, rangeY, signMap }) =>
  JSON.stringify([
    !!showCoordinates,
    rangeX,
    rangeY,
    signMap?.length ?? 0,
    signMap?.[0]?.length ?? 0,
  ]);

const limitsOf = ({ maxWidth, maxHeight, maxVertexSize }) =>
  [maxWidth, maxHeight, maxVertexSize].join();

export default class BoundedGoban extends Component {
  constructor(props) {
    super(props);

    this.state = {
      vertexSize: 1,
      visibility: "hidden",
    };

    // The board's size is fixed + perVertex * vertexSize in each direction;
    // the last two measurements at different sizes give both parts.
    this.samples = [];
    // While resizing: the largest size seen to fit, the smallest seen to overflow.
    this.round = null;

    this.handleRef = (el) => {
      this.element = el;

      let { ref } = this.props.innerProps ?? {};
      if (typeof ref === "function") ref(el);
      else if (ref != null) ref.current = el;
    };
  }

  componentDidMount() {
    this.measure();
  }

  componentDidUpdate(prevProps, prevState) {
    let reshaped = shapeOf(prevProps) !== shapeOf(this.props);
    if (reshaped) this.samples = [];

    if (reshaped || limitsOf(prevProps) !== limitsOf(this.props)) {
      this.round = null;
      this.measure();
    } else if (
      this.state.visibility !== "visible" ||
      (this.round != null && this.state.vertexSize !== prevState.vertexSize)
    ) {
      this.measure();
    }
  }

  componentWillUnmount() {
    this.observer?.disconnect();
  }

  // Not laid out yet, e.g. inside `display: none`: measure once it is.
  waitForLayout() {
    if (this.observer != null || typeof ResizeObserver === "undefined") return;

    this.observer = new ResizeObserver(() => {
      let { width, height } = this.element.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;

      this.observer.disconnect();
      this.observer = null;
      this.measure();
    });

    this.observer.observe(this.element);
  }

  predict(maxWidth, maxHeight) {
    let [[s1, w1, h1], [s2, w2, h2] = []] = this.samples.slice(-2);

    if (s2 == null) {
      return Math.floor(s1 * Math.min(maxWidth / w1, maxHeight / h1));
    }

    let solve = (max, v1, v2) => {
      let perVertex = (v2 - v1) / (s2 - s1);
      return perVertex > 0
        ? (max - (v2 - perVertex * s2)) / perVertex
        : Infinity;
    };

    return Math.floor(
      Math.min(solve(maxWidth, w1, w2), solve(maxHeight, h1, h2)),
    );
  }

  measure() {
    let {
      maxWidth = Infinity,
      maxHeight = Infinity,
      maxVertexSize = Infinity,
      onResized = () => {},
    } = this.props;

    if (this.element == null) return;

    let { width, height } = this.element.getBoundingClientRect();
    if (!(width > 0 && height > 0)) return this.waitForLayout();

    let size = Math.min(this.state.vertexSize, maxVertexSize);
    let fits = width <= maxWidth && height <= maxHeight;
    let round = this.round ?? { fit: 0, over: Infinity, start: size };

    this.samples = [
      ...this.samples.filter(([s]) => s !== size),
      [size, width, height],
    ].slice(-2);

    if (fits) round.fit = Math.max(round.fit, size);
    else round.over = Math.min(round.over, size);

    let predicted = this.predict(maxWidth, maxHeight);

    // One measurement can't tell the part of the board that scales from the
    // part that doesn't, so it predicts too small a size when the board fits:
    // try the next size up before settling.
    if (fits && this.samples.length < 2 && Number.isFinite(predicted)) {
      predicted = Math.max(predicted, size + 1);
    }

    let target = Math.min(Math.max(predicted, 1), maxVertexSize);
    if (!Number.isFinite(target)) target = size;

    // Grow toward the prediction but never to a size seen to overflow; shrink
    // until it fits. Either way the range narrows, so this settles.
    let next = fits
      ? Math.min(Math.max(target, size), round.over - 1)
      : Math.max(Math.min(target, size - 1), round.fit, 1);
    let settled = next === size;
    let resized = settled && next !== round.start;

    this.round = settled ? null : round;

    if (next !== this.state.vertexSize || this.state.visibility !== "visible") {
      this.setState(
        {
          vertexSize: next,
          visibility: settled ? "visible" : this.state.visibility,
        },
        resized ? onResized : undefined,
      );
    } else if (resized) {
      onResized();
    }
  }

  render() {
    let { innerProps = {}, style = {}, maxVertexSize = Infinity } = this.props;

    return h(Goban, {
      ...this.props,

      innerProps: { ...innerProps, ref: this.handleRef },

      // An explicit size keeps a flex or grid container from stretching the
      // element, which would then be measured instead of the board.
      style: {
        visibility: this.state.visibility,
        width: "max-content",
        height: "max-content",
        ...style,
      },

      vertexSize: Math.min(this.state.vertexSize, maxVertexSize),
    });
  }
}

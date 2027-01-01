import { createElement as h, Component } from "preact";
import classnames from "classnames";

import { avg, vertexEvents, signEquals } from "./helper.js";
import Marker from "./Marker.js";

const absoluteStyle = (zIndex) => ({
  position: "absolute",
  zIndex,
});

// A font taller than the line height overflows the box without being cut off,
// so the height is compared with the box's limit instead.
const isClipped = (element) =>
  element != null &&
  (element.scrollWidth > element.clientWidth ||
    element.scrollHeight > parseFloat(getComputedStyle(element).maxHeight));

function updateTooltip(vertex, marker, hovered) {
  let { type, label, tooltip } = marker ?? {};
  let title =
    tooltip ??
    (label != null &&
    (type !== "label" ||
      (hovered && isClipped(vertex.querySelector(".shudan-marker"))))
      ? String(label)
      : null);

  if (title) vertex.setAttribute("title", title);
  else vertex.removeAttribute("title");
}

// Consumers may rebuild these objects on every render or edit them in place,
// so compare their contents with a copy of what was last rendered.
const renderedFields = {
  position: [0, 1],
  marker: ["type", "label", "tooltip"],
  ghostStone: ["sign", "type", "faint"],
  heat: ["strength", "text"],
};

const sameFields = (a, b, fields) =>
  a === b || (a != null && b != null && fields.every((f) => a[f] === b[f]));

const pick = (entry, fields) => {
  if (entry == null || typeof entry !== "object") return entry;

  let copy = {};
  for (let f of fields) copy[f] = entry[f];
  return copy;
};

const snapshot = (props) => ({
  ...props,
  marker: pick(props.marker, renderedFields.marker),
  ghostStone: pick(props.ghostStone, renderedFields.ghostStone),
  heat: pick(props.heat, renderedFields.heat),
});

function sameProps(prev, next) {
  for (let key in next) {
    let fields = renderedFields[key];
    if (!(key in prev)) return false;
    if (
      fields
        ? !sameFields(prev[key], next[key], fields)
        : prev[key] !== next[key]
    )
      return false;
  }

  for (let key in prev) {
    if (!(key in next)) return false;
  }

  return true;
}

export default class Vertex extends Component {
  constructor(props) {
    super(props);

    this.handleRef = (el) => (this.element = el);
    this.eventHandlers = {};

    for (let eventName of vertexEvents) {
      this.eventHandlers[eventName] = (evt) => {
        if (eventName === "MouseEnter") {
          updateTooltip(evt.currentTarget, this.props.marker, true);
        }

        this.props[`on${eventName}`]?.(evt, this.props.position);
      };
    }
  }

  shouldComponentUpdate(nextProps) {
    return !sameProps(this.rendered, nextProps);
  }

  componentDidMount() {
    if (this.props.marker != null) this.syncTooltip();
  }

  componentDidUpdate() {
    if (this.markerChanged) this.syncTooltip();
  }

  syncTooltip() {
    let { marker } = this.props;
    let hovered = marker?.type === "label" && this.element.matches(":hover");

    updateTooltip(this.element, marker, hovered);
  }

  render() {
    let {
      position,
      shift,
      random,
      sign,
      heat,
      paint,
      paintLeft,
      paintRight,
      paintTop,
      paintBottom,
      paintTopLeft,
      paintTopRight,
      paintBottomLeft,
      paintBottomRight,
      dimmed,
      marker,
      ghostStone,
      animate,
      selected,
      selectedLeft,
      selectedRight,
      selectedTop,
      selectedBottom,
    } = this.props;

    let rendered = snapshot(this.props);
    this.markerChanged =
      this.rendered != null &&
      !sameFields(this.rendered.marker, rendered.marker, renderedFields.marker);
    this.rendered = rendered;

    let label = marker?.label == null ? "" : String(marker.label);

    // Listen only for the events someone handles, plus mouseenter while a
    // label might need measuring for its tooltip.
    let measuresLabel =
      marker?.type === "label" &&
      marker.tooltip == null &&
      marker.label != null;
    let eventProps = {};

    for (let eventName of vertexEvents) {
      if (
        this.props[`on${eventName}`] != null ||
        (eventName === "MouseEnter" && measuresLabel)
      ) {
        eventProps[`on${eventName}`] = this.eventHandlers[eventName];
      }
    }

    let markerMarkup = (zIndex) =>
      !!marker &&
      h(Marker, {
        key: "marker",
        sign,
        type: marker.type,
        label: marker.label,
        zIndex,
      });

    return h(
      "div",
      {
        ref: this.handleRef,
        "data-x": position[0],
        "data-y": position[1],

        style: {
          position: "relative",
        },
        className: classnames(
          "shudan-vertex",
          `shudan-random_${random}`,
          `shudan-sign_${sign}`,
          {
            [`shudan-shift_${shift}`]: !!shift,
            [`shudan-heat_${!!heat && heat.strength}`]: !!heat,
            "shudan-dimmed": dimmed,
            "shudan-animate": animate,

            [`shudan-paint_${paint > 0 ? 1 : -1}`]: !!paint,
            "shudan-paintedleft": !!paint && signEquals(paintLeft, paint),
            "shudan-paintedright": !!paint && signEquals(paintRight, paint),
            "shudan-paintedtop": !!paint && signEquals(paintTop, paint),
            "shudan-paintedbottom": !!paint && signEquals(paintBottom, paint),

            "shudan-selected": selected,
            "shudan-selectedleft": selectedLeft,
            "shudan-selectedright": selectedRight,
            "shudan-selectedtop": selectedTop,
            "shudan-selectedbottom": selectedBottom,

            [`shudan-marker_${marker?.type}`]: !!marker?.type,
            "shudan-smalllabel":
              marker?.type === "label" &&
              (label.includes("\n") || label.length >= 3),

            [`shudan-ghost_${ghostStone?.sign}`]: !!ghostStone,
            [`shudan-ghost_${ghostStone?.type}`]: !!ghostStone?.type,
            "shudan-ghost_faint": !!ghostStone?.faint,
          },
        ),
        ...eventProps,
      },

      !sign && markerMarkup(0),
      !sign &&
        !!ghostStone &&
        h("div", {
          key: "ghost",
          className: "shudan-ghost",
          style: absoluteStyle(1),
        }),

      h(
        "div",
        { key: "stone", className: "shudan-stone", style: absoluteStyle(2) },

        !!sign &&
          h(
            "div",
            {
              key: "inner",
              className: classnames(
                "shudan-inner",
                "shudan-stone-image",
                `shudan-random_${random}`,
                `shudan-sign_${sign}`,
              ),
              style: absoluteStyle(),
            },
            sign,
          ),

        !!sign && markerMarkup(),
      ),

      (!!paint || !!paintLeft || !!paintRight || !!paintTop || !!paintBottom) &&
        h("div", {
          key: "paint",
          className: "shudan-paint",
          style: {
            ...absoluteStyle(3),
            "--shudan-paint-opacity": avg(
              (!!paint
                ? [paint]
                : [paintLeft, paintRight, paintTop, paintBottom].map(
                    (x) => x !== 0 && !isNaN(x),
                  )
              ).map((x) => Math.abs(x ?? 0) * 0.5),
            ),
            "--shudan-paint-box-shadow": [
              signEquals(paintLeft, paintTop, paintTopLeft)
                ? [Math.sign(paintTop), "-.5em -.5em"]
                : null,
              signEquals(paintRight, paintTop, paintTopRight)
                ? [Math.sign(paintTop), ".5em -.5em"]
                : null,
              signEquals(paintLeft, paintBottom, paintBottomLeft)
                ? [Math.sign(paintBottom), "-.5em .5em"]
                : null,
              signEquals(paintRight, paintBottom, paintBottomRight)
                ? [Math.sign(paintBottom), ".5em .5em"]
                : null,
            ]
              .filter((x) => !!x && x[0] !== 0)
              .map(
                ([sign, translation]) =>
                  `${translation} 0 0 var(${
                    sign > 0
                      ? "--shudan-black-background-color"
                      : "--shudan-white-background-color"
                  })`,
              )
              .join(","),
          },
        }),

      !!selected &&
        h("div", {
          key: "selection",
          className: "shudan-selection",
          style: absoluteStyle(4),
        }),

      h("div", {
        key: "heat",
        className: "shudan-heat",
        style: absoluteStyle(5),
      }),
      heat?.text != null &&
        h(
          "div",
          {
            key: "heatlabel",
            className: "shudan-heatlabel",
            style: absoluteStyle(6),
          },
          heat.text && heat.text.toString(),
        ),
    );
  }
}

import type { Component, JSXChild } from "../shared/types.ts";
import { appendChild, toNode } from "./children.ts";
import { setProp } from "./props.ts";
import { applyRef } from "./ref.ts";

const SVG_NS = "http://www.w3.org/2000/svg";
const EMPTY: Record<string, unknown> = {};

/**
 * Namespace per tag, resolved once and cached.
 *
 * A dashless tag the HTML parser does not know (`path`, `circle`, `feBlend`,
 * `foreignObject`, …) is an SVG tag. This replaces a hardcoded tag list, so
 * every SVG element works and the bundle stays small. HTML tags that also
 * exist in SVG (`a`, `title`, `script`, `style`) stay HTML: use
 * `document.createElementNS` directly for those inside an `<svg>`.
 */
const svgTags = new Map<string, boolean>();

function createNode(tag: string): Element {
  let svg = svgTags.get(tag);
  if (svg === undefined) {
    svg =
      !tag.includes("-") &&
      document.createElement(tag) instanceof HTMLUnknownElement;
    svgTags.set(tag, svg);
  }
  return svg
    ? document.createElementNS(SVG_NS, tag)
    : document.createElement(tag);
}

/** `<></>` — a real `DocumentFragment`, no wrapper element, no marker. */
export function Fragment(props: { children?: JSXChild }): DocumentFragment {
  const fragment = document.createDocumentFragment();
  appendChild(fragment, props.children);
  return fragment;
}

/**
 * Create a native DOM node for one JSX element.
 *
 * Function components are called immediately and are never instantiated,
 * tracked or re-run by the runtime.
 */
export function createElement(
  type: string | Component<any>,
  props: Record<string, any> | null,
): Node {
  if (typeof type === "function") return toNode(type(props ?? EMPTY));

  const el = createNode(type);

  if (props) {
    // Children first: `<select value="b">` needs its options to exist before
    // the value property is assigned.
    appendChild(el, props["children"]);
    for (const key in props) {
      if (key !== "children" && key !== "ref") setProp(el, key, props[key]);
    }
    // Refs run last so the node is complete when the callback sees it.
    if (props["ref"] != null) applyRef(el, props["ref"]);
  }

  return el;
}

import type { IntrinsicElementsFor } from "../jsx.ts";
import type { Component, JSXChild, JSXNode } from "../shared/types.ts";
import { createElement } from "./create-element.ts";

export { Fragment } from "./create-element.ts";

/** Automatic runtime entry point. Returns a real DOM node. */
export function jsx(
  type: string | Component<any>,
  props: Record<string, any> | null,
): Node {
  return createElement(type, props);
}

/** Static-children variant. Same behaviour: nothing is cached or diffed. */
export const jsxs = jsx;

export declare namespace JSX {
  /** JSX expressions evaluate to native nodes. */
  type Element = Node;
  type ElementType = string | ((props: any) => JSXNode);
  interface ElementChildrenAttribute {
    children: {};
  }
  interface IntrinsicAttributes {}
  interface IntrinsicElements extends IntrinsicElementsFor<JSXChild> {}
}

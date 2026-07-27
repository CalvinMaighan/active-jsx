import type { IntrinsicElementsFor } from "../jsx.ts";
import { devHooks } from "../shared/dev.ts";
import type { Component, JSXChild, JSXNode } from "../shared/types.ts";
import { createElement } from "./create-element.ts";

export { Fragment } from "./create-element.ts";
export { jsx, jsxs } from "./jsx-runtime.ts";

interface Source {
  fileName?: string;
  lineNumber?: number;
  columnNumber?: number;
}

function warn(message: string, ...details: unknown[]): void {
  console.warn(`[active-jsx] ${message}`, ...details);
}

// Importing this module (tsconfig `"jsx": "react-jsxdev"`) turns on the
// diagnostics used across the runtime. Production never imports it.
devHooks.duplicateKey = (key) =>
  warn(
    `duplicate key ${String(key)} in list(): entries are matched by key, so duplicates are rebuilt on every update`,
  );
devHooks.badChild = (child) =>
  warn(
    "unsupported JSX child; expected a node, primitive, array or reactive value",
    child,
  );
devHooks.badEvent = (name, value) =>
  warn(`invalid handler for "${name}"`, value);
devHooks.badRef = (ref) => warn("invalid ref", ref);
devHooks.reparent = (node) =>
  warn(
    "a node that already has a parent was inserted somewhere else; it is moved, not copied",
    node,
  );
devHooks.disposedRegion = () =>
  warn("region update ignored: its anchors are no longer in a document");
devHooks.unsafeHTML = (html) =>
  warn(`unsafeHTML() output is not escaped: ${html.slice(0, 80)}`);
devHooks.subscriberError = (error) =>
  warn("a reactive binding threw; other subscribers are unaffected", error);

/** Development JSX entry point: same DOM output, extra diagnostics. */
export function jsxDEV(
  type: string | Component<any>,
  props: Record<string, any> | null,
  _key?: unknown,
  _isStaticChildren?: boolean,
  source?: Source,
): Node {
  try {
    return createElement(type, props);
  } catch (error) {
    if (source?.fileName && error instanceof Error) {
      error.message += `\n    at ${source.fileName}:${source.lineNumber}:${source.columnNumber}`;
    }
    throw error;
  }
}

export declare namespace JSX {
  type Element = Node;
  type ElementType = string | ((props: any) => JSXNode);
  interface ElementChildrenAttribute {
    children: {};
  }
  interface IntrinsicAttributes {}
  interface IntrinsicElements extends IntrinsicElementsFor<JSXChild> {}
}

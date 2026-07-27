import type { IntrinsicElementsFor } from "../jsx.ts";
import { devHooks } from "../shared/dev.ts";
import { jsx, type ServerComponent } from "./jsx-runtime.ts";
import type { SafeHtml, ServerChild } from "./render.ts";

export { Fragment, jsx, jsxs } from "./jsx-runtime.ts";

devHooks.unsafeHTML = (html) =>
  console.warn(
    `[active-jsx] unsafeHTML() bypasses escaping: ${html.slice(0, 80)}`,
  );

/** Development JSX entry point for the server renderer. */
export function jsxDEV(
  type: string | ServerComponent<any>,
  props: Record<string, any> | null,
): SafeHtml {
  return jsx(type, props);
}

export declare namespace JSX {
  type Element = SafeHtml;
  type ElementType = string | ((props: any) => ServerChild);
  interface ElementChildrenAttribute {
    children: {};
  }
  interface IntrinsicAttributes {}
  interface IntrinsicElements extends IntrinsicElementsFor<ServerChild> {}
}

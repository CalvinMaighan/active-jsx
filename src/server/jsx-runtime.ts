import type { IntrinsicElementsFor } from "../jsx.ts";
import { attributes } from "./attributes.ts";
import {
  isSafeHtml,
  render,
  type SafeHtml,
  type ServerChild,
  safe,
} from "./render.ts";

const VOID_ELEMENTS = new Set(
  "area,base,br,col,embed,hr,img,input,link,meta,param,source,track,wbr".split(
    ",",
  ),
);

const EMPTY: Record<string, unknown> = {};

/** `<></>` — children only, no wrapper markup. */
export function Fragment(props: { children?: ServerChild }): SafeHtml {
  return safe(render(props.children));
}

export type ServerComponent<P = {}> = (
  props: P & { children?: ServerChild },
) => ServerChild;

/** Serializing JSX runtime: JSX becomes an HTML string, never a DOM node. */
export function jsx(
  type: string | ServerComponent<any>,
  props: Record<string, any> | null,
): SafeHtml {
  if (typeof type === "function") {
    const result = type(props ?? EMPTY);
    return isSafeHtml(result) ? result : safe(render(result));
  }

  const attrs = attributes(props ?? EMPTY);
  if (VOID_ELEMENTS.has(type)) return safe(`<${type}${attrs}>`);
  return safe(`<${type}${attrs}>${render(props?.["children"])}</${type}>`);
}

export const jsxs = jsx;

export declare namespace JSX {
  /** JSX expressions evaluate to serialized HTML. */
  type Element = SafeHtml;
  type ElementType = string | ((props: any) => ServerChild);
  interface ElementChildrenAttribute {
    children: {};
  }
  interface IntrinsicAttributes {}
  interface IntrinsicElements extends IntrinsicElementsFor<ServerChild> {}
}

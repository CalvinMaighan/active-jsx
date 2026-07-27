import { devHooks } from "../shared/dev.ts";
import { isReactiveValue } from "../shared/reactive-value.ts";
import { HTML } from "../shared/symbols.ts";
import { escapeText } from "./escape.ts";

/** Already-serialized, already-escaped HTML. */
export interface SafeHtml {
  readonly [HTML]: string;
}

export type ServerChild =
  | SafeHtml
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | { get(): unknown; subscribe(subscriber: (value: any) => void): () => void }
  | readonly ServerChild[];

export function isSafeHtml(value: unknown): value is SafeHtml {
  return typeof value === "object" && value !== null && HTML in value;
}

/** Internal: wrap a string the renderer itself produced. */
export function safe(html: string): SafeHtml {
  return { [HTML]: html };
}

/**
 * Insert trusted HTML without escaping.
 *
 * Only ever pass markup you generated yourself. Passing user input here is an
 * XSS vulnerability; see the security section of the README.
 */
export function unsafeHTML(html: string): SafeHtml {
  devHooks.unsafeHTML?.(html);
  return safe(html);
}

/** Serialize a JSX tree to an HTML string. Text is escaped by default. */
export function render(node: ServerChild): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "object") {
    if (HTML in node) return (node as SafeHtml)[HTML];
    if (Array.isArray(node)) {
      let out = "";
      for (const child of node) out += render(child);
      return out;
    }
    if (isReactiveValue(node)) return render(node.get() as ServerChild);
  }
  return escapeText(String(node));
}

/** `render` prefixed with a doctype, for a complete document. */
export function renderDocument(node: ServerChild): string {
  return `<!doctype html>${render(node)}`;
}

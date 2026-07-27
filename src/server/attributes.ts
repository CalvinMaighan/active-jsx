import { isReactiveValue } from "../shared/reactive-value.ts";
import type { StyleMap } from "../shared/types.ts";
import { escapeAttribute } from "./escape.ts";

const SKIP = new Set(["children", "ref"]);
/** Names that cannot be serialized safely, e.g. from a spread of JSON. */
const INVALID_NAME = /[\s"'>/=]/;

function isEventKey(key: string): boolean {
  if (key[0] !== "o" || key[1] !== "n" || key.length < 3) return false;
  const third = key[2]!;
  return third === ":" || third !== third.toLowerCase();
}

function kebab(name: string): string {
  return name.includes("-")
    ? name
    : name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

function attribute(name: string, value: unknown): string {
  if (value == null || value === false) return "";
  if (INVALID_NAME.test(name)) return "";
  if (value === true) return ` ${name}`;
  return ` ${name}="${escapeAttribute(String(value))}"`;
}

function styleAttribute(value: unknown): string {
  if (value == null || value === false) return "";
  if (typeof value !== "object") return attribute("style", value);

  let css = "";
  for (const property in value as StyleMap) {
    const entry = (value as StyleMap)[property];
    const resolved = isReactiveValue(entry) ? entry.get() : entry;
    if (resolved == null || resolved === false || resolved === "") continue;
    css += `${kebab(property)}:${resolved};`;
  }
  return css ? attribute("style", css) : "";
}

function datasetAttributes(value: unknown): string {
  if (value == null || typeof value !== "object") return "";
  let out = "";
  for (const key in value as Record<string, unknown>) {
    const entry = (value as Record<string, unknown>)[key];
    const resolved = isReactiveValue(entry) ? entry.get() : entry;
    out += attribute(`data-${kebab(key)}`, resolved);
  }
  return out;
}

/** Serialize JSX props into an attribute string (leading space included). */
export function attributes(props: Record<string, unknown>): string {
  let out = "";
  for (const key in props) {
    // Handlers are client-only: HTML output never carries JavaScript.
    if (SKIP.has(key) || isEventKey(key)) continue;

    const raw = props[key];
    const value = isReactiveValue(raw) ? raw.get() : raw;

    if (key === "style") out += styleAttribute(value);
    else if (key === "dataset") out += datasetAttributes(value);
    else if (key === "className" || key === "class") {
      out += attribute("class", value);
    } else if (key === "htmlFor") out += attribute("for", value);
    else out += attribute(key, value);
  }
  return out;
}

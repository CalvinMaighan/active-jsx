import { isReactiveValue } from "../shared/reactive-value.ts";
import type { StyleMap } from "../shared/types.ts";
import { addEvent } from "./events.ts";
import { bind } from "./reactive.ts";

/**
 * Props that must go through the DOM property, not the attribute: the
 * attribute is only the *initial* value for these, or does not exist at all.
 */
const PROPERTIES = new Set([
  "value",
  "checked",
  "selected",
  "disabled",
  "hidden",
  "muted",
  "open",
  "indeterminate",
  "multiple",
  "readOnly",
  "required",
  "textContent",
  "innerHTML",
  "srcObject",
  "volume",
  "playbackRate",
  "currentTime",
]);

function isEventKey(key: string, value: unknown): boolean {
  if (key[0] !== "o" || key[1] !== "n" || key.length < 3) return false;
  const third = key[2]!;
  return (
    typeof value === "function" ||
    third === ":" ||
    third !== third.toLowerCase()
  );
}

function apply(el: Element, value: unknown, set: (value: unknown) => void) {
  if (isReactiveValue(value)) bind(el, value, set);
  else set(value);
}

/** Set one JSX prop. `children` and `ref` are handled by the caller. */
export function setProp(el: Element, key: string, value: unknown): void {
  if (isEventKey(key, value)) {
    addEvent(el, key, value);
    return;
  }

  if (key === "class" || key === "className") {
    apply(el, value, (next) => {
      if (next == null || next === false) el.removeAttribute("class");
      else el.setAttribute("class", String(next));
    });
    return;
  }

  if (key === "style") {
    setStyle(el, value);
    return;
  }

  if (key === "dataset") {
    setDataset(el, value as Record<string, unknown>);
    return;
  }

  apply(el, value, (next) => setAttributeOrProperty(el, key, next));
}

function setAttributeOrProperty(
  el: Element,
  key: string,
  value: unknown,
): void {
  if (PROPERTIES.has(key) && key in el) {
    const current = (el as any)[key];
    (el as any)[key] =
      typeof current === "boolean" ? Boolean(value) : (value ?? "");
    return;
  }

  const name = key === "htmlFor" ? "for" : key;
  if (value == null || value === false) el.removeAttribute(name);
  else el.setAttribute(name, value === true ? "" : String(value));
}

function styleName(property: string): string {
  return property.includes("-")
    ? property
    : property.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}

function setStyleProperty(
  style: CSSStyleDeclaration,
  property: string,
  value: unknown,
): void {
  const name = styleName(property);
  if (value == null || value === false || value === "") {
    style.removeProperty(name);
  } else {
    style.setProperty(name, String(value));
  }
}

function setStyle(el: Element, value: unknown): void {
  if (value == null || typeof value === "string" || isReactiveValue(value)) {
    apply(el, value, (next) => {
      if (next == null || next === false) el.removeAttribute("style");
      else el.setAttribute("style", String(next));
    });
    return;
  }

  // Object form: each property is bound on its own, so a reactive `opacity`
  // never rewrites `transform`.
  const style = (el as HTMLElement).style;
  for (const property in value as StyleMap) {
    const entry = (value as StyleMap)[property];
    if (isReactiveValue(entry)) {
      bind(el, entry, (next) => setStyleProperty(style, property, next));
    } else {
      setStyleProperty(style, property, entry);
    }
  }
}

function setDataValue(data: DOMStringMap, key: string, value: unknown): void {
  if (value == null || value === false) delete data[key];
  else data[key] = String(value);
}

function setDataset(el: Element, value: Record<string, unknown>): void {
  const data = (el as HTMLElement).dataset;
  for (const key in value) {
    const entry = value[key];
    if (isReactiveValue(entry)) {
      bind(el, entry, (next) => setDataValue(data, key, next));
    } else {
      setDataValue(data, key, entry);
    }
  }
}

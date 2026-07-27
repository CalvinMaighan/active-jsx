const TEXT = /[&<>]/g;
const ATTRIBUTE = /[&<>"]/g;

const REPLACEMENTS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const replace = (character: string) => REPLACEMENTS[character] as string;

/** Escape text content. Applied to every child by default. */
export function escapeText(value: string): string {
  return value.replace(TEXT, replace);
}

/** Escape a double-quoted attribute value. Applied to every attribute. */
export function escapeAttribute(value: string): string {
  return value.replace(ATTRIBUTE, replace);
}

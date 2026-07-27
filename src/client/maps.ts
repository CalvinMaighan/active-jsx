import { isReactiveValue } from "../shared/reactive-value.ts";
import type { ClassMap, ReactiveValue, StyleMap } from "../shared/types.ts";

/**
 * `class={classMap({ active: isActive, loading })}`
 *
 * Returns a plain string when nothing is reactive, otherwise a reactive string
 * that re-emits only when the computed class list actually changes.
 */
export function classMap(map: ClassMap): string | ReactiveValue<string> {
  const sources: ReactiveValue<unknown>[] = [];
  for (const name in map) {
    const entry = map[name];
    if (isReactiveValue(entry)) sources.push(entry);
  }

  const compute = () => {
    let out = "";
    for (const name in map) {
      const entry = map[name];
      if (isReactiveValue(entry) ? entry.get() : entry) {
        out = out ? `${out} ${name}` : name;
      }
    }
    return out;
  };

  if (sources.length === 0) return compute();

  return {
    get: compute,
    subscribe(subscriber) {
      let last = compute();
      const emit = () => {
        const next = compute();
        if (next === last) return;
        last = next;
        subscriber(next);
      };
      const unsubscribes = sources.map((source) => source.subscribe(emit));
      return () => {
        for (const unsubscribe of unsubscribes) unsubscribe();
      };
    },
  };
}

/**
 * Identity helper for readability: `style={styleMap({ opacity, transform })}`.
 *
 * Style objects already accept reactive values per property, and each property
 * is bound separately.
 */
export const styleMap = <T extends StyleMap>(style: T): T => style;

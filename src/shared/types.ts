/**
 * The structural reactive protocol understood by active-jsx.
 *
 * Anything with `get()` and `subscribe()` works: `@calvinjs/active-state`
 * (through `fromStore`), a hand written signal, or a test double.
 */
export interface ReactiveValue<T = unknown> {
  get(): T;
  /** Returns an unsubscribe function. Implementations may emit immediately. */
  subscribe(subscriber: (value: T) => void): () => void;
}

/** A value that may be static or reactive. */
export type Reactive<T> = T | ReactiveValue<T>;

export type Cleanup = () => void;

/** Anything that can be used as a JSX child. */
export type JSXChild =
  | Node
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | ReactiveValue<any>
  | readonly JSXChild[];

/** What a component is allowed to return. */
export type JSXNode = JSXChild;

export type Component<P = {}> = (props: P & { children?: JSXChild }) => JSXNode;

export interface RefObject<T> {
  current: T | null;
}

/** A ref callback may return a cleanup function. */
export type RefCallback<T> = (node: T) => void | Cleanup;

export type Ref<T> = RefCallback<T> | RefObject<T>;

/** Event handler with a correctly typed `currentTarget`. */
export type EventHandler<E extends Event, T extends EventTarget> = (
  event: E & { currentTarget: T },
) => void;

/** Long form event handler for `capture`, `once`, `passive` and `signal`. */
export interface EventDescriptor<
  E extends Event = Event,
  T extends EventTarget = EventTarget,
> extends AddEventListenerOptions {
  handler: EventHandler<E, T>;
}

export type StyleValue = string | number | null | undefined | false;

export type StyleMap = {
  [property: string]: Reactive<StyleValue>;
};

export type ClassMap = {
  [className: string]: Reactive<unknown>;
};

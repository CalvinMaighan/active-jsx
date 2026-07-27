import type {
  EventDescriptor,
  EventHandler,
  Reactive,
  Ref,
  StyleMap,
} from "./shared/types.ts";

/** Value accepted by a plain HTML attribute. */
export type AttrValue = Reactive<string | number | boolean | null | undefined>;

type PropValue<V> = V extends string ? string | number : V;

/**
 * The primitive-valued properties of a native element, made optional and
 * reactive. Object-valued members (`style`, `dataset`, `classList`, methods,
 * child collections) drop out and are re-declared explicitly below.
 */
type NativeProps<E> = {
  [K in keyof E as E[K] extends string | number | boolean | null | undefined
    ? K
    : never]?: Reactive<PropValue<E[K]>>;
};

type Handler<E extends Event, T extends EventTarget> =
  | EventHandler<E, T>
  | EventDescriptor<E, T>;

/**
 * Multi-word event names also accept the familiar camelCase spelling
 * (`onKeyDown` as well as `onKeydown`). The runtime lowercases everything
 * after `on`, so both resolve to the same native event.
 */
interface EventAliases {
  DblClick: "dblclick";
  KeyDown: "keydown";
  KeyUp: "keyup";
  KeyPress: "keypress";
  MouseDown: "mousedown";
  MouseUp: "mouseup";
  MouseMove: "mousemove";
  MouseEnter: "mouseenter";
  MouseLeave: "mouseleave";
  MouseOver: "mouseover";
  MouseOut: "mouseout";
  PointerDown: "pointerdown";
  PointerUp: "pointerup";
  PointerMove: "pointermove";
  PointerEnter: "pointerenter";
  PointerLeave: "pointerleave";
  PointerCancel: "pointercancel";
  PointerOver: "pointerover";
  PointerOut: "pointerout";
  TouchStart: "touchstart";
  TouchEnd: "touchend";
  TouchMove: "touchmove";
  TouchCancel: "touchcancel";
  DragStart: "dragstart";
  DragEnd: "dragend";
  DragEnter: "dragenter";
  DragLeave: "dragleave";
  DragOver: "dragover";
  ContextMenu: "contextmenu";
  FocusIn: "focusin";
  FocusOut: "focusout";
  BeforeInput: "beforeinput";
  AnimationStart: "animationstart";
  AnimationEnd: "animationend";
  AnimationIteration: "animationiteration";
  TransitionStart: "transitionstart";
  TransitionEnd: "transitionend";
  TransitionRun: "transitionrun";
  TransitionCancel: "transitioncancel";
  CompositionStart: "compositionstart";
  CompositionEnd: "compositionend";
  CompositionUpdate: "compositionupdate";
  LoadStart: "loadstart";
  LoadedData: "loadeddata";
  LoadedMetadata: "loadedmetadata";
  CanPlay: "canplay";
  CanPlayThrough: "canplaythrough";
  RateChange: "ratechange";
  TimeUpdate: "timeupdate";
  VolumeChange: "volumechange";
  DurationChange: "durationchange";
  ScrollEnd: "scrollend";
}

type Events<T extends EventTarget> = {
  [K in keyof GlobalEventHandlersEventMap as `on${Capitalize<K>}`]?: Handler<
    GlobalEventHandlersEventMap[K],
    T
  >;
} & {
  [K in keyof EventAliases as `on${K & string}`]?: Handler<
    GlobalEventHandlersEventMap[EventAliases[K]],
    T
  >;
};

export interface DataAttributes {
  [attribute: `data-${string}`]: AttrValue;
  [attribute: `aria-${string}`]: AttrValue;
  /** Escape hatch for namespaced/custom event names: `on:my-event`. */
  [event: `on:${string}`]:
    | EventHandler<any, any>
    | EventDescriptor<any, any>
    | undefined;
}

export interface CommonProps<E extends Element, Child> {
  children?: Child;
  ref?: Ref<E>;
  class?: Reactive<string | false | null | undefined>;
  style?: Reactive<string | false | null | undefined> | StyleMap;
  dataset?: Record<string, AttrValue>;
  for?: AttrValue;
}

export type HTMLProps<E extends Element, Child> = Omit<
  NativeProps<E>,
  "class" | "style" | "children" | "for"
> &
  CommonProps<E, Child> &
  Events<E> &
  DataAttributes;

/**
 * SVG attributes are hyphenated and mostly exposed as animated objects, so the
 * mapped-property approach is useless here: they stay loosely typed.
 */
export type SVGProps<E extends Element, Child> = CommonProps<E, Child> &
  Events<E> & {
    [attribute: string]: any;
  };

export type CustomElementProps<Child> = CommonProps<HTMLElement, Child> &
  Events<HTMLElement> & {
    [attribute: string]: any;
  };

/**
 * Attributes with no matching DOM property, so the mapped types above cannot
 * find them.
 */
interface TagAttributes {
  meta: { charset?: AttrValue; property?: AttrValue };
  img: { crossorigin?: AttrValue; fetchpriority?: AttrValue };
  link: { crossorigin?: AttrValue; imagesrcset?: AttrValue };
  script: { crossorigin?: AttrValue };
  iframe: { allowtransparency?: AttrValue };
}

type HTMLIntrinsics<Child> = {
  [K in keyof HTMLElementTagNameMap]: HTMLProps<
    HTMLElementTagNameMap[K],
    Child
  > &
    (K extends keyof TagAttributes ? TagAttributes[K] : {});
};

type SVGIntrinsics<Child> = Omit<
  {
    [K in keyof SVGElementTagNameMap]: SVGProps<SVGElementTagNameMap[K], Child>;
  },
  keyof HTMLElementTagNameMap
>;

/**
 * Every native tag, plus any hyphenated tag (custom elements) without needing
 * a declaration merge.
 */
export type IntrinsicElementsFor<Child> = HTMLIntrinsics<Child> &
  SVGIntrinsics<Child> & {
    [tag: `${string}-${string}`]: CustomElementProps<Child>;
  };

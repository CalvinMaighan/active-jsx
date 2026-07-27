/**
 * Type-level tests. Compiled by `bun run test:types`, never executed.
 */
import {
  type Component,
  createRef,
  list,
  type ReactiveValue,
  region,
  when,
} from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

const count = signal(0);
const flag = signal(false);
const text = signal("hi");

// --- refs point at the exact native element -------------------------------
const inputRef = createRef<HTMLInputElement>();
const withObjectRef = <input ref={inputRef} />;
const currentValue: string | undefined = inputRef.current?.value;

const withCallbackRef = (
  <canvas
    ref={(node) => {
      const context: CanvasRenderingContext2D | null = node.getContext("2d");
      return () => context?.reset();
    }}
  />
);

// --- events ---------------------------------------------------------------
const button = (
  <button
    onClick={(event) => {
      const target: HTMLButtonElement = event.currentTarget;
      const x: number = event.clientX;
      target.disabled = x > 0;
    }}
    onKeyDown={{ handler: (event) => event.key, once: true }}
  />
);

// --- reactive children and props ------------------------------------------
const reactive = (
  <div class={text} title={text} hidden={flag} data-count={count}>
    {count}
    {text}
  </div>
);

const style = <div style={{ opacity: count, transform: "none" }} />;

// --- function components --------------------------------------------------
const Card: Component<{ title: string; count?: ReactiveValue<number> }> = ({
  title,
  count: total,
  children,
}) => (
  <article>
    <h2>{title}</h2>
    {total}
    {children}
  </article>
);

const card = (
  <Card title="hello" count={count}>
    <p>body</p>
  </Card>
);

// --- helpers --------------------------------------------------------------
const conditional = when(
  flag,
  () => <b>on</b>,
  () => <i>off</i>,
);

const users = signal([{ id: 1, name: "ada" }]);
const rows = list(
  users,
  (user) => user.id,
  (user) => <li>{user.name}</li>,
);

const swapped = region(text, (value) => <span>{value}</span>);

// --- custom elements ------------------------------------------------------
const custom = <user-card name="ada" onClick={() => {}} />;

// --- rejected on purpose ---------------------------------------------------
const rejected = (
  <div
    // @ts-expect-error unknown props are not attributes by default
    notAnAttribute="x"
  />
);

const rejectedBoolean = (
  <button
    // @ts-expect-error disabled is a boolean property
    disabled="yes"
  />
);

const rejectedHandler = (
  <button
    // @ts-expect-error handlers must be functions or descriptors
    onClick={42}
  />
);

const rejectedRef = (
  <input
    // @ts-expect-error the ref must match the element type
    ref={createRef<HTMLCanvasElement>()}
  />
);

const rejectedComponentProp = (
  // @ts-expect-error title is required and must be a string
  <Card title={12} />
);

export {
  button,
  card,
  conditional,
  currentValue,
  custom,
  reactive,
  rejected,
  rejectedBoolean,
  rejectedComponentProp,
  rejectedHandler,
  rejectedRef,
  rows,
  style,
  swapped,
  withCallbackRef,
  withObjectRef,
};

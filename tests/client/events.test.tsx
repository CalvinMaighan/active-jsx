import { describe, expect, test } from "bun:test";
import { dispose } from "@calvinjs/active-jsx";

describe("events", () => {
  test("onClick uses addEventListener", () => {
    let clicks = 0;
    const button = (
      <button
        onClick={() => {
          clicks++;
        }}
      />
    ) as HTMLButtonElement;

    button.click();
    button.click();
    expect(clicks).toBe(2);
  });

  test("input handlers receive the native event", () => {
    let value = "";
    const input = (
      <input
        onInput={(event) => {
          value = (event.currentTarget as HTMLInputElement).value;
        }}
      />
    ) as HTMLInputElement;

    input.value = "typed";
    input.dispatchEvent(new Event("input"));
    expect(value).toBe("typed");
  });

  test("descriptor form supports once and capture", () => {
    let calls = 0;
    const button = (
      <button
        onClick={{
          handler: () => {
            calls++;
          },
          once: true,
        }}
      />
    ) as HTMLButtonElement;

    button.click();
    button.click();
    expect(calls).toBe(1);
  });

  test("on: keeps custom event name casing", () => {
    let detail: unknown;
    const el = (
      <div
        on:myEvent={(event: CustomEvent) => {
          detail = event.detail;
        }}
      />
    ) as HTMLDivElement;

    el.dispatchEvent(new CustomEvent("myEvent", { detail: 42 }));
    expect(detail).toBe(42);
  });

  test("dispose removes listeners", () => {
    let clicks = 0;
    const button = (
      <button
        onClick={() => {
          clicks++;
        }}
      />
    ) as HTMLButtonElement;

    button.click();
    dispose(button);
    button.click();
    expect(clicks).toBe(1);
  });

  test("invalid handlers throw", () => {
    expect(() => <button onClick={"nope" as any} />).toThrow(TypeError);
  });
});

import { describe, expect, test } from "bun:test";
import { dispose } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

const status = signal("online");

class UserCard extends HTMLElement {
  connectedCallback() {
    this.replaceChildren(
      <article class="user-card">
        <h2>{this.getAttribute("name")}</h2>
        <span data-status={status}>{status}</span>
      </article>,
    );
  }

  disconnectedCallback() {
    dispose(this);
  }
}

customElements.define("user-card", UserCard);

describe("web components", () => {
  test("renders JSX into light DOM and disposes on disconnect", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    host.appendChild(<user-card name="ada" />);

    const card = host.querySelector("user-card")!;
    expect(card.querySelector("h2")!.textContent).toBe("ada");
    expect(card.shadowRoot).toBe(null);
    expect(status.subscribers).toBe(2);

    status.set("away");
    expect(card.querySelector("span")!.textContent).toBe("away");

    host.remove();
    expect(status.subscribers).toBe(0);
  });
});

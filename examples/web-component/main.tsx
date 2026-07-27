import { dispose } from "@calvinjs/active-jsx";
import { signal } from "../signal.ts";

const clock = signal(new Date().toLocaleTimeString());
setInterval(() => clock.set(new Date().toLocaleTimeString()), 1000);

/** Light DOM by default: the page stylesheet applies, no shadow boundary. */
class UserCard extends HTMLElement {
  connectedCallback() {
    this.replaceChildren(
      <article class="user-card">
        <h2>{this.getAttribute("name")}</h2>
        <p class="muted">
          last seen <time>{clock}</time>
        </p>
      </article>,
    );
  }

  disconnectedCallback() {
    // Unsubscribes every binding this element created.
    dispose(this);
  }
}

customElements.define("user-card", UserCard);

const cards = document.querySelector("#app")!;
cards.append(
  <div class="cards">
    <user-card name="Ada Lovelace" />
    <user-card name="Grace Hopper" />
  </div>,
);

document.querySelector("#remove")!.addEventListener("click", () => {
  cards.querySelector("user-card")?.remove();
});

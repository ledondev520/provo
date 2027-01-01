import { h } from "../js/dom.js";
import { makeGrid, squareAt } from "../js/grid.js";
import { openOverlay } from "../js/overlay.js";

// The test must stop without a button, because the button can be in a dead
// area of the screen.
const IDLE_TIME = 8000;
const CLOSE_AFTER_TOUCH = 400;

export default {
  id: "touch",
  supported: (device) => device.touch,

  start(area, { t }) {
    let overlay = null;
    let timer = 0;

    async function run() {
      button.disabled = true;
      let grid = null;
      let squares = [];
      const found = new Set();

      overlay = await openOverlay("touch", () => {
        clearTimeout(timer);
        button.disabled = false;
        button.textContent = t("step.again");
        if (grid) showResult(grid, found);
      });
      const { el, close } = overlay;
      const rect = el.getBoundingClientRect();
      grid = makeGrid(rect.width, rect.height);
      squares = Array.from({ length: grid.total }, () => h("span"));
      el.style.gridTemplateColumns = `repeat(${grid.columns}, 1fr)`;
      const hint = h("p", { class: "overlay-hint" }, t("tests.touch.hint"));
      el.append(...squares, hint);

      const wait = () => {
        clearTimeout(timer);
        timer = setTimeout(close, IDLE_TIME);
      };
      const read = (event) => {
        // A mouse does not test the touch screen.
        if (event.pointerType !== "touch") return;
        const events = event.getCoalescedEvents?.() ?? [];
        for (const point of events.length > 0 ? events : [event]) {
          const index = squareAt(grid, el.getBoundingClientRect(), point.clientX, point.clientY);
          if (found.has(index)) continue;
          found.add(index);
          squares[index].className = "found";
          hint.remove();
          wait();
        }
      };
      const finish = (event) => {
        if (event.pointerType !== "touch" || found.size !== grid.total) return;
        clearTimeout(timer);
        timer = setTimeout(close, CLOSE_AFTER_TOUCH);
      };
      el.addEventListener("pointerdown", read);
      el.addEventListener("pointermove", read);
      el.addEventListener("pointerup", finish);
      el.addEventListener("pointercancel", finish);
      el.addEventListener("touchmove", (event) => event.preventDefault(), { passive: false });
      el.addEventListener("contextmenu", (event) => event.preventDefault());
      el.addEventListener("keydown", (event) => event.key === "Escape" && close());
      wait();
    }

    function showResult(grid, found) {
      const map = h(
        "div",
        { class: "touch-map", "aria-hidden": "true" },
        Array.from({ length: grid.total }, (_, i) => h("span", { class: found.has(i) ? "found" : "" })),
      );
      map.style.gridTemplateColumns = `repeat(${grid.columns}, 1fr)`;
      result.replaceChildren(
        h("p", {}, t("tests.touch.found", { n: found.size, total: grid.total })),
        ...(found.size < grid.total ? [map, h("p", { class: "soft" }, t("tests.touch.map"))] : []),
      );
    }

    const button = h("button", { class: "action", onclick: run }, t("step.start"));
    const result = h("div", { class: "result", role: "status" });
    area.append(button, result);
    return () => {
      clearTimeout(timer);
      overlay?.close();
    };
  },
};

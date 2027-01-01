import { test } from "node:test";
import assert from "node:assert/strict";

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.listeners = new Map();
    this.style = {};
    this.className = "";
    this.attributes = {};
    this.removed = false;
    this.disabled = false;
    this.textContent = "";
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((item) => item !== listener));
  }

  dispatch(type, event = {}) {
    event.target ??= this;
    event.currentTarget = this;
    for (const listener of this.listeners.get(type) ?? []) listener.call(this, event);
  }

  append(...children) {
    for (const child of children.flat()) {
      if (child === null || child === undefined) continue;
      if (typeof child === "object") child.parentNode = this;
      this.children.push(child);
    }
  }

  remove() {
    this.removed = true;
    this.parentNode?.removeChild(this);
  }

  removeChild(child) {
    this.children = this.children.filter((item) => item !== child);
    child.parentNode = null;
  }

  replaceChildren(...children) {
    this.children = [];
    this.append(...children);
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  focus() {
    globalThis.document.activeElement = this;
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: 48, height: 48 };
  }
}

class FakeDocument {
  constructor() {
    this.body = new FakeElement("body");
    this.activeElement = new FakeElement("button");
    this.listeners = new Map();
  }

  createElement(tagName) {
    return new FakeElement(tagName);
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.set(type, (this.listeners.get(type) ?? []).filter((item) => item !== listener));
  }
}

let touch;

async function loadTouch() {
  touch ??= (await import("../tests/touch.js")).default;
  return touch;
}

async function openTouch() {
  globalThis.document = new FakeDocument();
  globalThis.performance = { now: () => 1000 };
  const area = new FakeElement("div");
  (await loadTouch()).start(area, { t: () => "Touch" });
  const button = area.children[0];
  button.dispatch("click");
  await new Promise((resolve) => setImmediate(resolve));
  const overlay = document.body.children.find((child) => child.className === "overlay touch");
  assert.ok(overlay, "the touch overlay opens");
  return overlay;
}

test("a tap on the final square keeps the overlay until pointerup", async () => {
  const overlay = await openTouch();

  overlay.dispatch("pointerdown", { pointerType: "touch", clientX: 47, clientY: 47 });
  assert.equal(overlay.removed, false);

  overlay.dispatch("pointerup", { pointerType: "touch", clientX: 47, clientY: 47 });
  await new Promise((resolve) => setTimeout(resolve, 450));
  assert.equal(overlay.removed, true);
});

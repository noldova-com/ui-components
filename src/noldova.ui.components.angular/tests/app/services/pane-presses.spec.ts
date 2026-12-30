/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { PanePresses } from "../../../src/app/services/pane-presses";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("PanePresses", () => {
  let pane: HTMLElement;
  let time: TestTimeSource;
  let presses: PanePresses;
  let told: number;

  beforeEach(() => {
    pane = document.body.appendChild(document.createElement("div"));
    time = new TestTimeSource();
    told = 0;
    presses = new PanePresses(pane, time, () => told++);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    presses.dispose();
    pane.remove();
  });

  function send(target: Element, type: string, pointerId: number): void {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId }));
  }

  function toldAfter(...events: readonly (readonly [string, number])[]): number {
    for (const [type, pointer] of events)
      send(type === "pointerdown" ? pane : document.body, type, pointer);
    time.advance(0);
    return told;
  }

  it("tells of a press once its pointer is released, wherever that is, and only after the click", () => {
    send(pane, "pointerdown", 1);
    send(document.body, "pointerup", 1);
    const atRelease = told;
    time.advance(0);

    expect([atRelease, told]).toEqual([0, 1]);
    expect(toldAfter(["pointerup", 1])).toBe(1);
  });

  it.each(["pointerup", "pointercancel"])("goes on with a press when another pointer, pressed elsewhere, tells of its %s", type => {
    const during = toldAfter(["pointerdown", 1], [type, 2]);

    expect([during, toldAfter(["pointerup", 1])]).toEqual([0, 1]);
  });

  it("tells nothing of a cancelled press, and tells of the next one", () => {
    const cancelled = toldAfter(["pointerdown", 1], ["pointercancel", 1], ["pointerup", 1]);

    expect([cancelled, toldAfter(["pointerdown", 2], ["pointerup", 2])]).toEqual([0, 1]);
  });

  it.each(["pointerup", "pointercancel"])("waits for the last of two pointers held in the pane, which ends with %s", type => {
    const during = toldAfter(["pointerdown", 1], ["pointerdown", 2], ["pointerup", 1]);

    expect([during, toldAfter([type, 2])]).toEqual([0, 1]);
  });

  it("waits for a press that starts before it told of the last one", () => {
    const during = toldAfter(["pointerdown", 1], ["pointerup", 1], ["pointerdown", 1]);

    expect([during, toldAfter(["pointerup", 1])]).toEqual([0, 1]);
  });

  it("follows a pointer once when its release was never told", () => {
    expect(toldAfter(["pointerdown", 1], ["pointerdown", 1], ["pointerup", 1])).toBe(1);
  });

  it("listens to nothing and tells nothing once the pane has closed", () => {
    const signals: AbortSignal[] = [];
    const listen = document.addEventListener.bind(document);
    vi.spyOn(document, "addEventListener").mockImplementation((type: string, listener: EventListenerOrEventListenerObject, options?: AddEventListenerOptions | boolean) => {
      if (typeof options === "object" && options.signal !== undefined)
        signals.push(options.signal);
      listen(type, listener, options);
    });
    toldAfter(["pointerdown", 1]);
    send(pane, "pointerdown", 2);
    send(document.body, "pointerup", 2);
    presses.dispose();

    expect([signals.length, signals.every(t => t.aborted)]).toEqual([4, true]);
    expect(toldAfter(["pointerup", 1], ["pointerdown", 3], ["pointerup", 3])).toBe(0);
  });

  it("drops a release it hasn't told of yet as the pane closes", () => {
    send(pane, "pointerdown", 1);
    send(document.body, "pointerup", 1);
    presses.dispose();
    time.advance(0);

    expect(told).toBe(0);
  });
});

/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { HangLimitFixture } from "./hang-limit.fixture";
import { KeyScrollFixture } from "./key-scroll.fixture";

describe("KeyScrollFixture", () => {
  // A frame longer than a key's whole scroll takes, in milliseconds.
  const lateFrame = 400;
  let area: HTMLElement;

  beforeEach(() => {
    area = document.body.appendChild(document.createElement("div"));
    area.className = "area";
    area.tabIndex = 0;
    area.style.cssText = "width: 200px; height: 120px; overflow: auto; background-color: white;";
    area.appendChild(document.createElement("div")).style.cssText = "height: 2000px;";
    area.focus();
  });

  afterEach(() => area.remove());

  // Presses a key that moves nothing, and takes the page's clock to the shared bound once the wait for its scroll has begun.
  async function failureAsync(): Promise<string> {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const pressed = KeyScrollFixture.pressAsync(area, "{ArrowDown}").then(moved => `moved by ${moved}`, (error: unknown) => String(error));
      await vi.waitUntil(() => vi.getTimerCount() > 0, HangLimitFixture.wait);
      vi.advanceTimersByTime(HangLimitFixture.wait.timeout);
      return await pressed;
    } finally {
      vi.useRealTimers();
    }
  }

  it("gives how far a key scrolled the area, down and up, and leaves the area's style as it was", async () => {
    const style = area.style.cssText;

    const moves = [await KeyScrollFixture.pressAsync(area, "{ArrowDown}"), await KeyScrollFixture.pressAsync(area, "{ArrowUp}")];

    expect([moves, area.scrollTop, area.style.cssText]).toEqual([[40, -40], 0, style]);
  });

  it("loses no key when the page's next frame comes later than the whole scroll takes, and ends once the area has heard of its scroll (#885)", async () => {
    const moves: number[] = [];
    const heard: number[] = [];
    let last = 0;
    area.addEventListener("scroll", () => last = area.scrollTop);
    for (let press = 0; press < 2; press++) {
      area.addEventListener("keydown", () => requestAnimationFrame(() => {
        for (const end = performance.now() + lateFrame; performance.now() < end;);
      }), { once: true });
      moves.push(await KeyScrollFixture.pressAsync(area, "{ArrowDown}"));
      heard.push(last);
    }

    expect([moves, heard]).toEqual([[40, 40], [40, 80]]);
  });

  it("fails when the area prevents the key, and says so", async () => {
    area.addEventListener("keydown", event => event.preventDefault());

    expect(await failureAsync()).toMatch(/^Error: \{ArrowDown\} didn't scroll DIV\.area from 0 to a scroll end: it is at 0 after 0 scroll events, .* on the area, .*the area's handlers left it prevented at /u);
  });

  it("fails when the area doesn't have the focus, and says what has it", async () => {
    area.blur();

    expect(await failureAsync()).toMatch(/ on BODY, .* The key: keydown ArrowDown reached BODY at /u);
  });

  it("fails when the area has nothing to scroll", async () => {
    area.replaceChildren();

    expect(await failureAsync()).toMatch(/ and scrolls 120 over 120; .*the area's handlers left it unprevented at /u);
  });
});

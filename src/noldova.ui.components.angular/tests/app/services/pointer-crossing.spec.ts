/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { PointerGraceArea } from "../../../src/app/models/pointer-grace-area";
import { PointerCrossing } from "../../../src/app/services/pointer-crossing";
import { WindowPlaces } from "../../../src/app/services/window-places";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("PointerCrossing", () => {
  const area = new PointerGraceArea(new DOMPoint(15, 31), new DOMRect(0, 0, 30, 30), new DOMRect(0, 38, 30, 20));
  let from: HTMLElement;
  let toward: HTMLElement;
  let page: HTMLElement;
  let source: TestTimeSource;
  let crossing: PointerCrossing;
  let losses: number;

  beforeEach(() => {
    from = document.body.appendChild(document.createElement("button"));
    toward = document.body.appendChild(document.createElement("div"));
    page = document.body.appendChild(document.createElement("iframe"));
    source = new TestTimeSource();
    crossing = new PointerCrossing(document, source, new WindowPlaces(null));
    losses = 0;
  });

  afterEach(() => {
    crossing.stop();
    for (const element of [from, toward, page])
      element.remove();
  });

  function begin(target: EventTarget | null, clientY: number = 31): boolean {
    return crossing.begin(new PointerEvent("pointerleave", { relatedTarget: target, clientX: 15, clientY }), from, toward, area, () => losses++);
  }

  function tell(type: string, target: Element, clientY: number): void {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 15, clientY }));
  }

  it("begins on the way only, and not for a pointer that left for nowhere or strayed already", () => {
    expect([begin(document.body), begin(page), begin(null), begin(document.body, 90)]).toEqual([true, true, false, false]);
  });

  it("waits as long as the pointer needs beside a web page, and a short time on one, however it came there", () => {
    begin(document.body);
    source.advance(60_000);
    const beside = losses;
    tell("pointerover", page, 33);
    source.advance(299);
    tell("pointermove", document.body, 34);
    source.advance(60_000);
    const back = losses;
    tell("pointerover", page, 35);
    source.advance(300);

    expect([beside, back, losses]).toEqual([0, 0, 1]);
  });

  it.each(["from", "toward"])("is over once the pointer is on either side again: %s", side => {
    begin(page);
    tell("pointerover", side === "from" ? from : toward, side === "from" ? 5 : 45);
    source.advance(60_000);
    tell("pointermove", document.body, 200);

    expect([losses, source.timerCount]).toEqual([0, 0]);
  });

  it("tells a pointer whose time is up from one that strayed, where the two differ", () => {
    const told: string[] = [];
    crossing.begin(new PointerEvent("pointerleave", { relatedTarget: page, clientX: 15, clientY: 31 }), from, toward, area, () => told.push("strayed"), () => told.push("late"));
    source.advance(300);
    tell("pointermove", document.body, 200);

    expect(told).toEqual(["late", "strayed"]);
  });

  it("is lost once the pointer strays, and tells nothing after it stopped", () => {
    begin(document.body);
    tell("pointermove", document.body, 200);
    const strayed = losses;
    crossing.stop();
    tell("pointermove", document.body, 200);

    expect([strayed, losses]).toEqual([1, 1]);
  });
});

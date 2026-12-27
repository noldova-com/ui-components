/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";
import { onTestFinished } from "vitest";

import { ClockTokens } from "../../../src/app/models/clock-tokens";
import { MessageActionsWait } from "../../../src/app/services/message-actions-wait";
import { DomFixture } from "../../fixtures/dom.fixture";
import { TestTimeSource } from "../../fixtures/test-time-source";

describe("MessageActionsWait", () => {
  let time: TestTimeSource;
  let page: HTMLElement;
  let message: HTMLElement;
  let before: HTMLElement;
  let stop: () => void;

  beforeEach(() => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    page = document.createElement("div");
    page.innerHTML = `
      <p style="margin: 0; height: 100px">Text</p>
      <div class="nol-message" style="position: relative; height: 100px"><div class="nol-message-main">
        <div class="nol-message" id="inner">Inner</div>
        <div class="nol-message-actions" style="position: absolute; top: -30px; height: 30px; opacity: 1">Copy</div>
      </div></div>`;
    document.body.append(page);
    message = DomFixture.one(page, ".nol-message");
    before = DomFixture.one(page, "p");
    stop = TestBed.inject(MessageActionsWait).watch(message);
    onTestFinished(() => {
      stop();
      page.remove();
    });
  });

  function leave(from: HTMLElement, options: PointerEventInit): void {
    from.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, relatedTarget: before, clientY: message.getBoundingClientRect().top - 10, ...options }));
  }

  function isWaiting(): boolean {
    return message.classList.contains("nol-message-actions-waiting");
  }

  it("waits while the pointer is beside the actions, also over what is no message, and stops once it is no longer watched", () => {
    leave(message, {});
    const waiting = [isWaiting(), time.timerCount];
    stop();

    expect([waiting, isWaiting(), time.timerCount]).toEqual([[true, 2], false, 0]);
    leave(message, {});
    expect(isWaiting()).toBe(false);
  });

  it("doesn't wait for a pointer that is pressed, leaves the page, stays in the message or leaves a message inside it", () => {
    const inner = DomFixture.one(message, "#inner");
    const waited = [() => leave(message, { buttons: 1 }), () => leave(message, { relatedTarget: null }), () => leave(message, { relatedTarget: inner }), () => leave(inner, {})]
      .map(t => {
        t();
        return isWaiting();
      });

    expect(waited).toEqual([false, false, false, false]);
  });

  it("doesn't wait with no actions to show", () => {
    const actions = DomFixture.one(message, ".nol-message-actions");
    actions.style.display = "none";
    leave(message, {});
    const hidden = isWaiting();
    actions.remove();
    leave(message, {});

    expect([hidden, isWaiting()]).toEqual([false, false]);
  });

  it("ends the wait as soon as the pointer moves over the actions", () => {
    leave(message, {});
    const waiting = isWaiting();
    DomFixture.one(message, ".nol-message-actions")
      .dispatchEvent(new PointerEvent("pointermove", { bubbles: true, clientY: message.getBoundingClientRect().top - 10 }));

    expect([waiting, isWaiting(), time.timerCount]).toEqual([true, false, 0]);
  });

  it("ends the wait when a move comes from the document itself", () => {
    leave(message, {});
    const waiting = isWaiting();
    document.dispatchEvent(new PointerEvent("pointermove"));

    expect([waiting, isWaiting(), time.timerCount]).toEqual([true, false, 0]);
  });
});

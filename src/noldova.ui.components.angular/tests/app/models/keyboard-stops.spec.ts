/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { userEvent } from "vitest/browser";

import { KeyboardStops } from "../../../src/app/models/keyboard-stops";
import { DomFixture } from "../../fixtures/dom.fixture";

describe("KeyboardStops", () => {
  let host: HTMLElement;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
  });

  afterEach(() => host.remove());

  it.each([
    { name: "a checked radio button's group", controls: "<input type=\"radio\" name=\"a\" checked class=\"from\"><input type=\"radio\" name=\"a\">" },
    { name: "a group with none checked", controls: "<input type=\"radio\" name=\"a\" class=\"from\"><input type=\"radio\" name=\"a\">" },
    { name: "a button before a checked group", controls: "<button class=\"from\"></button><input type=\"radio\" name=\"a\"><input type=\"radio\" name=\"a\" checked>" },
    { name: "a button before a group with none checked", controls: "<button class=\"from\"></button><input type=\"radio\" name=\"a\"><input type=\"radio\" name=\"a\">" },
    { name: "one group before another", controls: "<input type=\"radio\" name=\"a\" checked class=\"from\"><input type=\"radio\" name=\"b\"><input type=\"radio\" name=\"b\" checked>" },
    { name: "a group before one of the same name in a form", controls: "<input type=\"radio\" name=\"a\" checked class=\"from\"><form><input type=\"radio\" name=\"a\"></form>" },
    { name: "a radio button without a name", controls: "<input type=\"radio\" checked class=\"from\"><input type=\"radio\">" },
    { name: "a disabled, a hidden and an untabbable control", controls: "<button class=\"from\"></button><button disabled></button><button style=\"visibility: hidden\"></button><button tabindex=\"-1\"></button><input>" }
  ])("names the control the browser's Tab goes to from $name", async ({ controls }) => {
    host.innerHTML = `${controls}<button class="end"></button>`;
    const from = DomFixture.one(host, ".from");
    from.focus();
    const next = [...host.querySelectorAll<HTMLElement>("button, input")]
      .find(t => KeyboardStops.has(t, from) && (from.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0);

    await userEvent.tab();

    expect(document.activeElement).toBe(next);
  });
});

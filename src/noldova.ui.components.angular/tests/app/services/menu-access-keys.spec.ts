/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, ElementRef, EnvironmentInjector, createEnvironmentInjector } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { BrowserSystem } from "../../../src/app/services/browser-system";
import { MenuAccessKeys } from "../../../src/app/services/menu-access-keys";

describe("MenuAccessKeys", () => {
  function injectorIn(view: EventTarget | null): EnvironmentInjector {
    return createEnvironmentInjector([
      { provide: DOCUMENT, useValue: { defaultView: view } },
      { provide: ElementRef, useValue: new ElementRef(document.createElement("div")) },
      { provide: BrowserSystem, useValue: { isApple: false } },
      MenuAccessKeys
    ], TestBed.inject(EnvironmentInjector));
  }

  function send(view: EventTarget, type: string, key: string, held: readonly string[]): void {
    const code = key.length === 1 ? `Key${key.toUpperCase()}` : `${key}Left`;
    view.dispatchEvent(new KeyboardEvent(type, { key, code, altKey: held.includes("Alt"), shiftKey: held.includes("Shift"), ctrlKey: held.includes("Control") }));
  }

  // Each step is a key pressed with + or let go with -.
  function shownAfter(steps: readonly string[]): boolean {
    const view = new EventTarget();
    const injector = injectorIn(view);
    const keys = injector.get(MenuAccessKeys);
    keys.addLetter();
    const held = new Set<string>();
    for (const step of steps) {
      const key = step.slice(1);
      if (step.startsWith("+"))
        held.add(key);
      else
        held.delete(key);
      send(view, step.startsWith("+") ? "keydown" : "keyup", key, [...held]);
    }
    const isShown = keys.isShown();
    injector.destroy();
    return isShown;
  }

  it("listens to nothing until an item names a letter, and stops when the last one names none, until one does again", () => {
    const view = new EventTarget();
    const injector = injectorIn(view);
    const keys = injector.get(MenuAccessKeys);
    const seen: boolean[] = [];
    const press = (): void => {
      send(view, "keydown", "Alt", ["Alt"]);
      seen.push(keys.isShown());
    };
    press();
    const removes = [keys.addLetter(), keys.addLetter()];
    press();
    for (const remove of removes) {
      remove();
      press();
    }
    keys.addLetter();
    press();
    injector.destroy();

    expect(seen).toEqual([false, true, true, false, true]);
  });

  const chords: (readonly [readonly string[], boolean])[] = [
    [["+x", "+Alt"], false],
    [["+x", "+Alt", "-x", "-Alt", "+Alt"], true],
    [["+x", "-x", "+Alt"], true],
    ...["Shift", "Control"].flatMap((t): (readonly [readonly string[], boolean])[] => [
      [["+Alt", `+${t}`, `-${t}`], true],
      [[`+${t}`, "+Alt", `-${t}`], true],
      [["+Alt", `+${t}`, "+x", `-${t}`], false],
      [["+Alt", `+${t}`, "+x", "-x", `-${t}`], false],
      [["+Alt", "+x", "-x", `+${t}`, `-${t}`], false],
      [["+x", "+Alt", "-x", `+${t}`, `-${t}`], false]
    ])
  ];
  for (const [steps, isShown] of chords)
    it(`${isShown ? "shows" : "hides"} the letters after ${steps.join(" ")}`, () => {
      expect(shownAfter(steps)).toBe(isShown);
    });

  it("forgets the keys held when the window loses the focus, whose release it never hears", () => {
    const view = new EventTarget();
    const injector = injectorIn(view);
    const keys = injector.get(MenuAccessKeys);
    keys.addLetter();
    send(view, "keydown", "x", []);
    view.dispatchEvent(new Event("blur"));
    send(view, "keydown", "Alt", ["Alt"]);

    expect(keys.isShown()).toBe(true);
    injector.destroy();
  });

  it("shows no letters where the page has no window, as when prerendered", () => {
    const injector = injectorIn(null);
    const keys = injector.get(MenuAccessKeys);
    const remove = keys.addLetter();
    const isShown = keys.isShown();
    remove();

    expect([isShown, keys.isShown()]).toEqual([false, false]);
    injector.destroy();
  });
});

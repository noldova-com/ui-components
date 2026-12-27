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

  function pressAlt(view: EventTarget): void {
    view.dispatchEvent(new KeyboardEvent("keydown", { key: "Alt", altKey: true }));
  }

  it("listens to nothing until an item names a letter, and stops with its bar", () => {
    const view = new EventTarget();
    const injector = injectorIn(view);
    const keys = injector.get(MenuAccessKeys);
    pressAlt(view);
    const before = keys.isShown();
    keys.listen();
    pressAlt(view);
    const listening = keys.isShown();
    view.dispatchEvent(new Event("blur"));
    injector.destroy();
    pressAlt(view);

    expect([before, listening, keys.isShown()]).toEqual([false, true, false]);
  });

  it("shows no letters where the page has no window, as when prerendered", () => {
    const injector = injectorIn(null);
    const keys = injector.get(MenuAccessKeys);
    keys.listen();

    expect(keys.isShown()).toBe(false);
    injector.destroy();
  });
});

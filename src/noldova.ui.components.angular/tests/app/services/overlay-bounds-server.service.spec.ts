/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { EnvironmentInjector, PLATFORM_ID, createEnvironmentInjector } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { OverlayBoundsService } from "../../../src/app/services/overlay-bounds.service";

describe("OverlayBoundsService outside a browser", () => {
  afterEach(() => vi.restoreAllMocks());

  it("places nothing in the page and watches nothing when it starts outside a browser, as when a page is prerendered", () => {
    const listen = vi.spyOn(window, "addEventListener");
    const scoped = createEnvironmentInjector([{ provide: PLATFORM_ID, useValue: "server" }, OverlayBoundsService], TestBed.inject(EnvironmentInjector));
    const before = document.body.innerHTML;
    const service = scoped.get(OverlayBoundsService);
    const after = document.body.innerHTML;
    const listened = listen.mock.calls.map(t => t[0]);
    scoped.destroy();

    expect(service).toBeInstanceOf(OverlayBoundsService);
    expect(after).toBe(before);
    expect(listened).toEqual([]);
  });
});

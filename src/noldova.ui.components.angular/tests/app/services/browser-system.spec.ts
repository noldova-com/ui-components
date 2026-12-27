/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { DOCUMENT, Injector } from "@angular/core";

import { BrowserSystem } from "../../../src/app/services/browser-system";

function systemOn(platform: string | null): BrowserSystem {
  const view = Object.isNull(platform) ? null : { navigator: { platform } };
  return Injector.create({ providers: [{ provide: DOCUMENT, useValue: { defaultView: view } }, BrowserSystem] }).get(BrowserSystem);
}

describe("BrowserSystem", () => {
  for (const [platform, isApple] of [["MacIntel", true], ["iPhone", true], ["iPad", true], ["Win32", false], ["Linux x86_64", false]] as const)
    it(`tells whether ${platform} is Apple's: ${isApple}`, () => {
      expect(systemOn(platform).isApple).toBe(isApple);
    });

  it("isn't Apple's where the page has no window, as when prerendered", () => {
    expect(systemOn(null).isApple).toBe(false);
  });
});

/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {} from "@vitest/browser-playwright";
import { cdp } from "vitest/browser";

export class EmulatedMediaFixture {
  private static readonly PLAYWRIGHT_DEFAULTS: ReadonlyMap<string, string> = new Map([["prefers-reduced-motion", "no-preference"],
    ["forced-colors", "none"], ["prefers-color-scheme", "light"], ["prefers-contrast", "no-preference"],
    ["prefers-reduced-transparency", "no-preference"]]);
  private static readonly LOADED: FontFaceLoadStatus = "loaded";
  private static readonly features: Map<string, string> = new Map(EmulatedMediaFixture.PLAYWRIGHT_DEFAULTS);

  public static emulateAsync(name: string, value: string): Promise<unknown> {
    EmulatedMediaFixture.features.set(name, value);
    return EmulatedMediaFixture.sendAsync();
  }

  public static holds(name: string, value: string): boolean {
    return EmulatedMediaFixture.features.get(name) === value;
  }

  public static resetAsync(): Promise<unknown> {
    for (const [name, value] of EmulatedMediaFixture.PLAYWRIGHT_DEFAULTS)
      EmulatedMediaFixture.features.set(name, value);
    return EmulatedMediaFixture.sendAsync();
  }

  // A change of media makes the browser set the page's stylesheets up again, with new font faces that hold no font yet. Text is then drawn in the
  // system's font until each font is back, mostly at once from the browser's cache, but not always. So the faces that held a font load it again here.
  private static async sendAsync(): Promise<void> {
    const held = new Set([...document.fonts].filter(t => t.status === EmulatedMediaFixture.LOADED).map(t => EmulatedMediaFixture.keyOf(t)));
    await cdp().send("Emulation.setEmulatedMedia", { features: [...EmulatedMediaFixture.features].map(([name, value]) => ({ name, value })) });
    await Promise.all([...document.fonts].filter(t => held.has(EmulatedMediaFixture.keyOf(t))).map(t => t.load()));
  }

  private static keyOf(face: FontFace): string {
    return [face.family, face.weight, face.style, face.stretch, face.unicodeRange].join();
  }
}

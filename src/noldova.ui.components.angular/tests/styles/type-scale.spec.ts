/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { InlineCodeComponent } from "../../src/app/components/inline-code/inline-code.component";
import { DefaultTheme } from "../../src/app/models/default-theme";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { FixtureTheme } from "../../src/testing/models/fixture-theme";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "../fixtures/dom.fixture";

class ScopeProbe {
  private readonly outside: HTMLElement;
  private readonly inside: HTMLElement;

  public constructor(scale: number) {
    const scope = document.body.appendChild(document.createElement("div"));
    scope.className = "nol-type-scope";
    scope.style.setProperty("--nol-type-scale", String(scale));
    this.inside = scope.appendChild(document.createElement("div"));
    this.outside = document.body.appendChild(document.createElement("div"));
  }

  public static scopedNames(): readonly string[] {
    const rules = Array.from(document.styleSheets).flatMap(t => Array.from(t.cssRules));
    const names = rules.flatMap(t => t instanceof CSSStyleRule && t.selectorText.split(",").some(u => u.trim() === ".nol-type-scope")
      ? Array.from(t.style) : []);
    return [...new Set(names.filter(t => t.startsWith("--nol-") && t !== "--nol-type-scale"))];
  }

  public static fixedNames(): readonly string[] {
    const root = document.documentElement.style;
    return ScopeProbe.scopedNames().filter(t => root.getPropertyValue(t.replace("--nol-", "--nol-look-fixed-")) !== "");
  }

  public measure(name: string, isInside: boolean): readonly number[] {
    const element = isInside ? this.inside : this.outside;
    element.style.padding = `var(${name})`;
    const style = getComputedStyle(element);
    return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(t => Number.parseFloat(t));
  }

  public static fontSizeOf(root: ParentNode, selector: string): number {
    return Number.parseFloat(getComputedStyle(DomFixture.one(root, selector)).fontSize);
  }

  public release(): void {
    this.inside.parentElement?.remove();
    this.outside.remove();
  }
}

@Component({
  imports: [InlineCodeComponent],
  template: `
    <p class="outside">Set <code nol-inline-code>EDITOR</code> now.</p>
    <div class="nol-type-scope" style="--nol-type-scale: 1.5"><p>Set <code nol-inline-code>EDITOR</code> now.</p><pre>EDITOR</pre></div>
  `,
  styles: ["pre { font-size: var(--nol-text-code); }"]
})
class InlineCodeHostComponent {
}

describe("type scale", () => {
  const borderBound = ["--nol-spinner-stroke", "--nol-text-area-min-height"];
  let probe: ScopeProbe | null = null;

  afterEach(() => {
    probe?.release();
    probe = null;
    AppearanceFixture.reset();
  });

  it("scales a size the kit's sizes are made of in a scope, and only the sizes", () => {
    const names = ScopeProbe.scopedNames();

    expect(names.length).toBeGreaterThan(200);
    expect(names).toEqual(expect.arrayContaining(["--nol-text-panel", "--nol-text-label", "--nol-line-label", "--nol-space-2", "--nol-icon", "--nol-chip"]));
    expect(names.filter(t => ["--nol-text-message", "--nol-text-code", "--nol-text-terminal", "--nol-border-width"].includes(t))).toEqual([]);
  });

  it("changes no size inside a scope at a scale of 1", () => {
    AppearanceFixture.apply();
    probe = new ScopeProbe(1);
    const current = probe;

    const changed = ScopeProbe.scopedNames().filter(t => current.measure(t, true).join() !== current.measure(t, false).join());

    expect(changed).toEqual([]);
  });

  for (const isThemed of [false, true])
    it(`grows every size inside a scope by its scale, ${isThemed ? "from a theme's sizes" : "from the kit's own"}`, () => {
      AppearanceFixture.apply(isThemed ? FixtureTheme.theme : DefaultTheme.theme, ThemeMode.Light);
      probe = new ScopeProbe(1.5);
      const current = probe;
      const skipped = [...borderBound, ...ScopeProbe.fixedNames()];

      expect(current.measure("--nol-space-2", false)[0]).toBeGreaterThan(0);
      const wrong = ScopeProbe.scopedNames().filter(t => !skipped.includes(t)).filter(t => {
        const outside = current.measure(t, false);
        return current.measure(t, true).some((u, i) => Math.abs(u - 1.5 * Number(outside[i])) > 0.02);
      });

      expect(wrong).toEqual([]);
    });

  it("keeps a theme's own list of sizes inside a scope as the theme gives it, since a list can't be multiplied", () => {
    AppearanceFixture.apply();
    const kitFixed = ScopeProbe.fixedNames();
    AppearanceFixture.apply(FixtureTheme.theme, ThemeMode.Light);
    probe = new ScopeProbe(1.5);
    const current = probe;
    const fixed = ScopeProbe.fixedNames();

    expect(kitFixed).toEqual([]);
    expect(fixed).toEqual(expect.arrayContaining(["--nol-quick-input-padding", "--nol-tooltip-padding", "--nol-dialog-title-padding"]));
    expect(fixed.filter(t => current.measure(t, true).join() !== current.measure(t, false).join())).toEqual([]);
    expect(current.measure("--nol-quick-input-padding", true).every(t => t > 0)).toBe(true);
  });

  it("keeps the border width out of a size it adds to, at any scale", () => {
    AppearanceFixture.apply();
    probe = new ScopeProbe(1.5);

    expect(probe.measure("--nol-text-area-min-height", true)[0]).toBeCloseTo(1.5 * (Number(probe.measure("--nol-text-area-min-height", false)[0]) - 2) + 2, 1);
    expect(probe.measure("--nol-spinner-stroke", true)).toEqual(probe.measure("--nol-spinner-stroke", false));
  });

  it("grows inline code with the text in a scope, and leaves a code block at the code size", () => {
    const fixture = TestBed.createComponent(InlineCodeHostComponent);
    fixture.detectChanges();
    const element = DomFixture.host(fixture);

    expect(ScopeProbe.fontSizeOf(element, ".nol-type-scope code")).toBeCloseTo(1.5 * ScopeProbe.fontSizeOf(element, ".outside code"), 2);
    expect(ScopeProbe.fontSizeOf(element, ".nol-type-scope pre")).toBeCloseTo(ScopeProbe.fontSizeOf(element, ".outside code"), 2);
  });
});

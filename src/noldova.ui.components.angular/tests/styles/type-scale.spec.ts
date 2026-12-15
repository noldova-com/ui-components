/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { ButtonComponent } from "../../src/app/components/button/button.component";
import { CodeBlockComponent } from "../../src/app/components/code-block/code-block.component";
import { InlineCodeComponent } from "../../src/app/components/inline-code/inline-code.component";
import { DefaultTheme } from "../../src/app/models/default-theme";
import { Theme } from "../../src/app/models/theme";
import { ButtonSize } from "../../src/app/enums/button-size";
import { ButtonVariant } from "../../src/app/enums/button-variant";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { ThemePainter } from "../../src/app/services/theme-painter";
import { ThemePainterResources } from "../../src/app/services/theme-painter.resources";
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
    return [...new Set(names.filter(t => t.startsWith("--nol-") && !t.startsWith("--nol-look-") && t !== "--nol-type-scale"))];
  }

  public static fixedNames(): readonly string[] {
    const root = document.documentElement.style;
    const unpainted = ["", ThemePainterResources.unsetValue];
    return ScopeProbe.scopedNames().filter(t => !unpainted.includes(root.getPropertyValue(t.replace("--nol-", "--nol-look-fixed-"))));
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

@Component({
  imports: [CodeBlockComponent],
  template: `
    <div class="outside"><nol-code-block code="npm test" /></div>
    <div class="nol-type-scope" style="--nol-type-scale: 1.5"><nol-code-block code="npm test" /></div>
  `
})
class CodeBlockHostComponent {
}

@Component({
  imports: [ButtonComponent],
  template: `<div class="nol-type-scope" [style.--nol-type-scale]="scale"><button nol-button [variant]="text" [size]="compact">Edit</button></div>`
})
class CompactButtonHostComponent {
  protected readonly scale: string = String(12 / 13);
  protected readonly text: ButtonVariant = ButtonVariant.Text;
  protected readonly compact: ButtonSize = ButtonSize.Compact;
}

class NestedScope {
  private readonly outer: HTMLElement;
  private readonly inner: HTMLElement;
  private readonly item: HTMLElement;
  private readonly painter: ThemePainter = new ThemePainter(DefaultTheme.theme);

  public constructor(outerTheme: Theme) {
    this.outer = document.body.appendChild(document.createElement("div"));
    this.painter.paint(this.outer, outerTheme, ThemeMode.Light);
    const scope = this.outer.appendChild(document.createElement("div"));
    scope.className = "nol-type-scope";
    scope.style.setProperty("--nol-type-scale", "1.5");
    this.inner = scope.appendChild(document.createElement("div"));
    this.item = this.inner.appendChild(document.createElement("div"));
  }

  public paintInner(theme: Theme): void {
    this.painter.paint(this.inner, theme, ThemeMode.Light);
  }

  public eraseInner(): void {
    this.painter.erase(this.inner);
  }

  public measure(name: string): readonly number[] {
    this.item.style.padding = `var(${name})`;
    const style = getComputedStyle(this.item);
    return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(t => Number.parseFloat(t));
  }

  public release(): void {
    this.outer.remove();
  }
}

describe("type scale", () => {
  const borderBound = ["--nol-spinner-stroke", "--nol-text-area-min-height"];
  let probe: ScopeProbe | null = null;
  let nested: NestedScope | null = null;

  afterEach(() => {
    probe?.release();
    probe = null;
    nested?.release();
    nested = null;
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

  it("grows a code block's padding in a scope and leaves its code at the code size", async () => {
    const fixture = TestBed.createComponent(CodeBlockHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const element = DomFixture.host(fixture);
    const outside = getComputedStyle(DomFixture.one(element, ".outside .nol-code-block-body > code"));
    const inside = getComputedStyle(DomFixture.one(element, ".nol-type-scope .nol-code-block-body > code"));

    expect(Number.parseFloat(outside.paddingTop)).toBeGreaterThan(0);
    expect(Number.parseFloat(inside.paddingTop)).toBeCloseTo(1.5 * Number.parseFloat(outside.paddingTop), 1);
    expect(Number.parseFloat(inside.paddingLeft)).toBeCloseTo(1.5 * Number.parseFloat(outside.paddingLeft), 1);
    expect(inside.fontSize).toBe(outside.fontSize);
  });

  it("grows a theme's one size where the default theme gives a list of sizes, and keeps it at a scale of 1", () => {
    const single = new Theme("fixture.single", "Single", new Map(), new Map(), new Map([["reference-card-padding", "8px"]]), new Map());
    AppearanceFixture.apply(single, ThemeMode.Light);
    probe = new ScopeProbe(1);

    expect(probe.measure("--nol-reference-card-padding", false)).toEqual([8, 8, 8, 8]);
    expect(probe.measure("--nol-reference-card-padding", true)).toEqual([8, 8, 8, 8]);

    probe.release();
    probe = new ScopeProbe(1.5);

    expect(probe.measure("--nol-reference-card-padding", true)).toEqual([12, 12, 12, 12]);
  });

  for (const outer of ["2px 4px", "8px"])
    it(`gives the default theme's sizes to a default theme painted in a scope inside a theme whose card padding is ${outer}`, () => {
      AppearanceFixture.apply();
      probe = new ScopeProbe(1.5);
      const expected = probe.measure("--nol-reference-card-padding", true);
      nested = new NestedScope(new Theme("fixture.outer", "Outer", new Map(), new Map(), new Map([["reference-card-padding", outer]]), new Map()));
      nested.paintInner(DefaultTheme.theme);

      expect(expected.every(t => t > 0)).toBe(true);
      expect(nested.measure("--nol-reference-card-padding")).toEqual(expected);
    });

  it("grows a theme painted in a scope by the scope's scale, and the parent's sizes again once it is erased", () => {
    AppearanceFixture.apply();
    probe = new ScopeProbe(1.5);
    const scaled = probe.measure("--nol-space-2", true);
    nested = new NestedScope(DefaultTheme.theme);
    const before = nested.measure("--nol-space-2");
    nested.paintInner(FixtureTheme.theme);
    const themed = nested.measure("--nol-space-2");
    nested.eraseInner();
    const after = nested.measure("--nol-space-2");
    AppearanceFixture.apply(FixtureTheme.theme, ThemeMode.Light);
    const fixtureScaled = probe.measure("--nol-space-2", true);

    expect(before).toEqual(scaled);
    expect(themed).toEqual(fixtureScaled);
    expect(themed).not.toEqual(scaled);
    expect(after).toEqual(scaled);
  });

  it("grows a row gap, a tree's row gap and the compact button height once in a scope, before, while and after a default theme is painted inside it",
    () => {
      AppearanceFixture.apply();
      probe = new ScopeProbe(1.5);
      const current = probe;
      const names = ["--nol-row-gap", "--nol-tree-row-gap", "--nol-button-compact-height"];
      const grown = names.map(t => 1.5 * Number(current.measure(t, false)[0]));
      nested = new NestedScope(DefaultTheme.theme);
      const inside = nested;
      const before = names.map(t => inside.measure(t)[0]);
      inside.paintInner(DefaultTheme.theme);
      const painted = names.map(t => inside.measure(t)[0]);
      inside.eraseInner();
      const after = names.map(t => inside.measure(t)[0]);

      expect(grown).toEqual([6, 6, 36]);
      expect(before).toEqual(grown);
      expect(painted).toEqual(grown);
      expect(after).toEqual(grown);
    });

  it("keeps a compact text button at the pointer target below a scale of 1", async () => {
    AppearanceFixture.apply();
    const fixture = TestBed.createComponent(CompactButtonHostComponent);
    await fixture.whenStable();

    expect(DomFixture.one(DomFixture.host(fixture), "button").getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  });

  it("keeps the pointer target and the smallest text sizes at their pixel minimums below a scale of 1, and shrinks the other sizes", () => {
    AppearanceFixture.apply();
    probe = new ScopeProbe(12 / 13);
    const current = probe;

    expect(["--nol-pointer-target", "--nol-icon-button-target", "--nol-button-compact-height"].map(t => current.measure(t, true)[0])).toEqual([24, 24, 24]);
    expect(["--nol-text-label", "--nol-text-small"].map(t => current.measure(t, true)[0])).toEqual([12, 12]);
    expect(current.measure("--nol-space-2", true)[0]).toBeCloseTo(12 / 13 * Number(current.measure("--nol-space-2", false)[0]), 2);
  });
});

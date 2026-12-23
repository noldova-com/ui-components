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
import { Typography } from "../../src/app/models/typography";
import { ButtonSize } from "../../src/app/enums/button-size";
import { ButtonVariant } from "../../src/app/enums/button-variant";
import { ThemeMode } from "../../src/app/enums/theme-mode";
import { TypographyPainter } from "../../src/app/services/typography-painter";
import { ThemePainter } from "../../src/app/services/theme-painter";
import { ThemePainterResources } from "../../src/app/services/theme-painter.resources";
import { FixtureTheme } from "../../src/testing/models/fixture-theme";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { Resources } from "../../src/resources";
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

  public static isSame(actual: readonly number[] = [], expected: readonly number[] = []): boolean {
    return actual.length === expected.length && actual.every((t, i) => Math.abs(t - Number(expected[i])) <= 0.02);
  }

  public static fontSizeOf(root: ParentNode, selector: string): number {
    return Number.parseFloat(getComputedStyle(DomFixture.one(root, selector)).fontSize);
  }

  public release(): void {
    this.inside.parentElement?.remove();
    this.outside.remove();
  }
}

class InlineCodeCase {
  public readonly panel: number;
  public readonly message: number;
  public readonly code: number;
  public readonly expected: number;
  public readonly sizes: string;

  public constructor(panel: number, message: number, code: number, expected: number) {
    this.panel = panel;
    this.message = message;
    this.code = code;
    this.expected = expected;
    this.sizes = `interface ${panel}, message ${message} and code ${code}`;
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
  private readonly beside: HTMLElement;
  private readonly painter: ThemePainter;

  public constructor(outerTheme: Theme, scale: number = 1.5, defaultTheme: Theme = DefaultTheme.theme) {
    this.painter = new ThemePainter(defaultTheme);
    this.outer = document.body.appendChild(document.createElement("div"));
    this.painter.paint(this.outer, outerTheme, ThemeMode.Light);
    const scope = this.outer.appendChild(document.createElement("div"));
    scope.className = "nol-type-scope";
    scope.style.setProperty("--nol-type-scale", String(scale));
    this.inner = scope.appendChild(document.createElement("div"));
    this.item = this.inner.appendChild(document.createElement("div"));
    this.beside = this.outer.appendChild(document.createElement("div"));
  }

  public paintInner(theme: Theme): void {
    this.painter.paint(this.inner, theme, ThemeMode.Light);
  }

  public eraseInner(): void {
    this.painter.erase(this.inner);
  }

  public measure(name: string, isInside: boolean = true): readonly number[] {
    const element = isInside ? this.item : this.beside;
    element.style.padding = `var(${name})`;
    const style = getComputedStyle(element);
    return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(t => Number.parseFloat(t));
  }

  public release(): void {
    this.outer.remove();
  }
}

class ThemeCase {
  public readonly name: string;
  public readonly theme: Theme;
  public readonly defaultTheme: Theme;
  public readonly bound: readonly string[];

  public constructor(name: string, theme: Theme, defaultTheme: Theme, bound: readonly string[] = []) {
    this.name = name;
    this.theme = theme;
    this.defaultTheme = defaultTheme;
    this.bound = bound;
  }
}

class HandSetCase {
  public readonly name: string;
  public readonly theme: Theme;

  public constructor(name: string, theme: Theme) {
    this.name = name;
    this.theme = theme;
  }
}

class GapCase {
  public readonly scale: number;
  public readonly rowGap: number;
  public readonly treeRowGap: number;

  public constructor(scale: number, rowGap: number, treeRowGap: number) {
    this.scale = scale;
    this.rowGap = rowGap;
    this.treeRowGap = treeRowGap;
  }
}

describe("type scale", () => {
  const borderBound = ["--nol-spinner-stroke", "--nol-text-area-min-height"];
  const empty = new Theme("fixture.empty", "Empty", new Map(), new Map(), new Map(), new Map());
  const rowHeights = ["--nol-row-height", "--nol-tab-pill", "--nol-menu-item-height", "--nol-field-height", "--nol-button-height", "--nol-button-compact-height",
    "--nol-tree-row-height", "--nol-dropdown-row-height", "--nol-code-header-height", "--nol-section-header-height", "--nol-quick-input-row-height",
    "--nol-quick-input-field-height", "--nol-choice-pill", "--nol-reference-badge-height", "--nol-reference-pill-height"];
  const floored = ["--nol-pointer-target", "--nol-icon-button-target", "--nol-window-row-height", "--nol-text-label",
    "--nol-text-small", "--nol-line-label", "--nol-line-tooltip", ...rowHeights];
  const appSizes: ReadonlyMap<string, string> = new Map([["sash", "5px"], ["band-gap", "7px"], ["tree-row-gap", "6px"], ["row-gap", "10px"],
    ["window-row-height", "40px"], ["button-compact-height", "30px"], ["section-header-space-above", "11px"], ["content-padding-inline", "13px"],
    ["spinner-stroke", "3px"], ["text-area-min-height", "70px"], ["reference-card-padding", "9px"]]);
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

  describe.each([
    new ThemeCase("the kit's default theme", DefaultTheme.theme, DefaultTheme.theme, borderBound),
    new ThemeCase("a theme with formulas of its own", FixtureTheme.theme, DefaultTheme.theme),
    new ThemeCase("an empty theme over a complete default theme of the app's own", empty, FixtureTheme.create(
      new Map(Resources.lookTokens.map(t => [t, appSizes.get(t) ?? String(DefaultTheme.theme.readLook(t))]))))
  ])("with $name", themed => {
    it.each([1, 12 / 13, 1.5])("grows every size once by %f, in a part under it and painted inside a part, and gives the part's back once erased", scale => {
      const names = ScopeProbe.scopedNames();
      const painter = new ThemePainter(themed.defaultTheme);
      AppearanceFixture.apply();
      nested = new NestedScope(DefaultTheme.theme, scale, themed.defaultTheme);
      const inside = nested;
      const before = names.map(t => inside.measure(t));
      inside.paintInner(themed.theme);
      const painted = names.map(t => inside.measure(t));
      inside.eraseInner();
      const after = names.map(t => inside.measure(t));
      painter.paint(document.documentElement, themed.theme, ThemeMode.Light);
      probe = new ScopeProbe(scale);
      const current = probe;
      const lists = ScopeProbe.fixedNames();
      const given = names.map(t => current.measure(t, false));
      const part = names.map(t => current.measure(t, true));
      const grown = names.map((t, i) => given[i]?.map(u => lists.includes(t) ? u : u * scale));
      const bound = [...themed.bound, ...scale < 1 ? floored : []];

      expect(names.filter((_, i) => !ScopeProbe.isSame(part[i], painted[i]))).toEqual([]);
      expect(names.filter((t, i) => !bound.includes(t) && !ScopeProbe.isSame(part[i], grown[i]))).toEqual([]);
      expect(names.filter((t, i) => floored.includes(t) && Number(part[i]?.[0]) < Number(grown[i]?.[0]) - 0.02)).toEqual([]);
      expect(after).toEqual(before);
    });
  });

  it.each([
    new HandSetCase("the default theme", DefaultTheme.theme),
    new HandSetCase("a theme with formulas of its own", FixtureTheme.theme)
  ])("follows sizes a page sets by itself on the root in the formulas of $name painted there, outside a part", ({ theme }) => {
    AppearanceFixture.apply(theme);
    const sizes = new Map([["--nol-tab-inset", "10px"], ["--nol-tab-pill", "40px"], ["--nol-icon", "20px"], ["--nol-space-3", "16px"]]);
    for (const [name, value] of sizes)
      document.documentElement.style.setProperty(name, value);
    probe = new ScopeProbe(1);
    const current = probe;
    const isOwn = theme === FixtureTheme.theme;

    expect(["--nol-row-gap", "--nol-content-padding-inline", "--nol-section-header-space-above"].map(t => current.measure(t, false)[0]))
      .toEqual([isOwn ? 20 : 2, 40, isOwn ? 20 : 16]);
  });

  it.each([new GapCase(1, 8, 6), new GapCase(1.5, 12, 9)])(
    "grows a theme's own row gap and an app's own tree row gap once, painted inside a part of scale $scale",
    ({ scale, rowGap, treeRowGap }) => {
      const looks = new Map(Resources.lookTokens.map(t => [t, t === "tree-row-gap" ? "6px" : String(DefaultTheme.theme.readLook(t))]));
      AppearanceFixture.apply();
      nested = new NestedScope(DefaultTheme.theme, scale, FixtureTheme.create(looks));
      nested.paintInner(empty);
      const tree = nested.measure("--nol-tree-row-gap")[0];
      nested.paintInner(FixtureTheme.theme);

      expect([nested.measure("--nol-row-gap")[0], tree]).toEqual([rowGap, treeRowGap]);
    });

  it.each([DefaultTheme.theme, FixtureTheme.theme])("gives a formula every other size a part grows as it is outside the part, with $name", theme => {
    AppearanceFixture.apply(theme);
    probe = new ScopeProbe(1.5);
    const current = probe;
    const looks = Resources.lookTokens.map(t => `--nol-${t}`);
    const grown = ScopeProbe.scopedNames().filter(t => !looks.includes(t));

    expect(grown.toSorted()).toEqual(ThemePainterResources.grownSizes.map(t => `--nol-${t}`).toSorted());
    expect(grown.map(t => current.measure(t, false)[0]).every(t => Number(t) > 0)).toBe(true);
    expect(grown.filter(t => !ScopeProbe.isSame(current.measure(t.replace("--nol-", "--nol-look-unscaled-"), true), current.measure(t, false)))).toEqual([]);
  });

  it.each(["--nol-message-block-gap", "--nol-message-sender-gap"])("keeps the root's %s under a theme outside a part, and grows the theme's inside", name => {
    AppearanceFixture.apply();
    nested = new NestedScope(FixtureTheme.theme);
    const unpainted = nested.measure(name)[0];
    nested.paintInner(FixtureTheme.theme);

    expect(nested.measure(name, false)[0]).toBeCloseTo(8, 2);
    expect(unpainted).toBeCloseTo(14.4, 2);
    expect(nested.measure(name)[0]).toBeCloseTo(14.4, 2);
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

  it.each([
    new InlineCodeCase(12, 13, 12, 12), new InlineCodeCase(13, 13, 12, 12), new InlineCodeCase(18, 13, 12, 12),
    new InlineCodeCase(12, 18, 12, 12 * 18 / 13), new InlineCodeCase(13, 18, 12, 12 * 18 / 13), new InlineCodeCase(18, 18, 12, 12 * 18 / 13),
    new InlineCodeCase(12, 13, 16, 16), new InlineCodeCase(13, 13, 16, 16), new InlineCodeCase(18, 13, 16, 16),
    new InlineCodeCase(12, 18, 16, 16 * 18 / 13), new InlineCodeCase(13, 18, 16, 16 * 18 / 13), new InlineCodeCase(18, 18, 16, 16 * 18 / 13),
    new InlineCodeCase(13, 13, 18, 18)
  ])("grows inline code from the code size with the message text alone in a scope at $sizes, and keeps the code size outside", sizes => {
    AppearanceFixture.apply();
    TypographyPainter.paint(document.documentElement, new Typography(sizes.panel, sizes.message, sizes.code));
    const fixture = TestBed.createComponent(InlineCodeHostComponent);
    fixture.detectChanges();
    const element = DomFixture.host(fixture);
    DomFixture.one(element, ".nol-type-scope").style.setProperty("--nol-type-scale", "var(--nol-message-scale)");

    expect(ScopeProbe.fontSizeOf(element, ".nol-type-scope code")).toBeCloseTo(sizes.expected, 1);
    expect(ScopeProbe.fontSizeOf(element, ".outside code")).toBeCloseTo(sizes.code, 1);
    expect(ScopeProbe.fontSizeOf(element, ".nol-type-scope pre")).toBeCloseTo(sizes.code, 1);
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

      expect(grown).toEqual([3, 3, 36]);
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

  it("keeps the pointer target, the rows, buttons and fields as high as it, and the smallest text sizes at their pixel minimums below a scale of 1, and shrinks the other sizes", () => {
    AppearanceFixture.apply();
    probe = new ScopeProbe(12 / 13);
    const current = probe;

    const targets = ["--nol-pointer-target", "--nol-icon-button-target", ...rowHeights];
    expect(targets.map(t => current.measure(t, true)[0])).toEqual(targets.map(() => 24));
    expect(["--nol-text-label", "--nol-text-small"].map(t => current.measure(t, true)[0])).toEqual([12, 12]);
    expect(current.measure("--nol-space-2", true)[0]).toBeCloseTo(12 / 13 * Number(current.measure("--nol-space-2", false)[0]), 2);
  });
});

/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ViewEncapsulation } from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { TerminalOutputStyle } from "../../../../src/app/enums/terminal-output-style";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { TerminalOutputLine } from "../../../../src/app/models/terminal-output-line";
import { TerminalOutputRun } from "../../../../src/app/models/terminal-output-run";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { AccessibilityFixture } from "../../../fixtures/accessibility.fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { EmulatedMediaFixture } from "../../../fixtures/emulated-media.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { TerminalOutputViewFixture } from "../../../fixtures/terminal-output-view.fixture";

const colored: readonly TerminalOutputLine[] = [
  new TerminalOutputLine("FAIL parser", false, [new TerminalOutputRun(4, 1, TerminalOutputRun.defaultColor, TerminalOutputStyle.Bold)]),
  new TerminalOutputLine("cube gray rgb inverse", false, [new TerminalOutputRun(4, 196), new TerminalOutputRun(1), new TerminalOutputRun(4, 234), new TerminalOutputRun(1),
    new TerminalOutputRun(3, TerminalOutputRun.rgb(40, 40, 60)), new TerminalOutputRun(1), new TerminalOutputRun(7, -1, -1, TerminalOutputStyle.Inverse)]),
  new TerminalOutputLine("black dim blue green", false, [new TerminalOutputRun(5, 0), new TerminalOutputRun(1), new TerminalOutputRun(3, -1, -1, TerminalOutputStyle.Dim),
    new TerminalOutputRun(1), new TerminalOutputRun(4, 4), new TerminalOutputRun(1), new TerminalOutputRun(5, 2)]),
  new TerminalOutputLine("Tests  1 failed", false)
];
const coloredText = "FAIL parser\ncube gray rgb inverse\nblack dim blue green\nTests  1 failed";
const looks: readonly (ThemeMode | "forced colors")[] = [ThemeMode.Light, ThemeMode.Dark, "forced colors"];

@Component({
  template: "",
  styleUrl: "../../../../src/styles/theme.css",
  encapsulation: ViewEncapsulation.None
})
class ThemeStylesheetHostComponent {
}

describe("TerminalOutputComponent", () => {
  afterEach(async () => {
    await ForcedColorsFixture.resetAsync();
    AppearanceFixture.reset();
  });

  it("shows its lines as one text, a line break before each line that doesn't continue the one before, and selects and copies it whole", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored);
    const selection = getSelection();
    selection?.selectAllChildren(terminal.body());

    expect([terminal.body().textContent, selection?.toString()]).toEqual([coloredText, coloredText]);
    expect(DomFixture.all(terminal.body(), "*").every(t => t.tagName === "SPAN" && t.children.length === 0)).toBe(true);
  });

  it("joins a line the terminal wrapped to the one before it, so it wraps again at the view's width", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored);
    terminal.change([new TerminalOutputLine("abc"), new TerminalOutputLine("def", true), new TerminalOutputLine("ghi")]);

    expect(terminal.body().textContent).toBe("abcdef\nghi");
  });

  it("reads to assistive technology as its text, with no element of its own for a run", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored);
    const coloredTexts = TerminalOutputViewFixture.squeezed(await AccessibilityFixture.namesAsync("StaticText"));
    const coloredGenerics = (await AccessibilityFixture.namesAsync("generic")).length;
    terminal.change(colored.map(t => new TerminalOutputLine(t.text, t.wraps)));
    const plainTexts = TerminalOutputViewFixture.squeezed(await AccessibilityFixture.namesAsync("StaticText"));
    const whole = TerminalOutputViewFixture.squeezed([coloredText]);

    expect([coloredTexts, plainTexts]).toEqual([whole, whole]);
    expect((await AccessibilityFixture.namesAsync("generic")).length).toBe(coloredGenerics);
  });

  for (const look of looks)
    it(`draws in its monospace font and size, in xterm's rows at the terminal's line height, with the terminal pane's insets, in ${look}`, async () => {
      const terminal = await TerminalOutputViewFixture.renderAsync(colored, look);
      const style = getComputedStyle(terminal.body());
      const probe = document.body.appendChild(document.createElement("span"));
      probe.style.fontFamily = "var(--nol-font-mono)";
      const mono = getComputedStyle(probe).fontFamily;
      probe.remove();
      const box = terminal.body().getBoundingClientRect();
      const first = terminal.spanOf("FAIL").getBoundingClientRect();

      expect(style.fontFamily).toBe(mono);
      AppearanceFixture.expectRem(style.fontSize, 0.75);
      expect(terminal.lineHeight(), "the row, against 12 × 1.3").toBeGreaterThan(AppearanceFixture.toPixels(0.75) * 1.3);
      AppearanceFixture.expectPixels(terminal.lineHeight(), terminal.xtermRow());
      AppearanceFixture.expectPixels(terminal.contentHeight(), terminal.lineHeight() * colored.length);
      AppearanceFixture.expectPixels(first.left - box.left, AppearanceFixture.toPixels(0.5));
      for (const padding of [style.paddingTop, style.paddingBottom])
        AppearanceFixture.expectRem(padding, 0.375);
      for (const padding of [style.paddingLeft, style.paddingRight])
        AppearanceFixture.expectRem(padding, 0.5);
    });

  for (const look of looks)
    it(`wraps a long line anywhere at the view's width into whole rows, with nothing to scroll sideways, in ${look}`, async () => {
      const terminal = await TerminalOutputViewFixture.renderAsync(colored, look);
      terminal.change([new TerminalOutputLine("x".repeat(400))], null, 10);
      const rows = terminal.contentHeight() / terminal.lineHeight();

      expect([getComputedStyle(terminal.body()).whiteSpace, getComputedStyle(terminal.body()).overflowWrap]).toEqual(["pre-wrap", "anywhere"]);
      expect(terminal.body().scrollWidth).toBe(terminal.body().clientWidth);
      expect(Math.round(rows)).toBeGreaterThan(1);
      AppearanceFixture.expectPixels(rows, Math.round(rows));
    });

  for (const mode of AppearanceFixture.modes)
    it(`draws on the terminal's background in its foreground, every run's text at least 4.5:1 against what it draws on, a color that keeps it as it is, an inverse run in the swapped defaults, a bold run bold, and selected text in the terminal's selection colors, in ${mode} mode`, async () => {
      const terminal = await TerminalOutputViewFixture.renderAsync(colored, mode);
      const low = terminal.spans().filter(t => t.textContent.trim().length > 0 && terminal.contrastOf(t) < 4.5).map(t => t.textContent);
      const inverse = getComputedStyle(terminal.spanOf("inverse"));
      const keptWord = mode === ThemeMode.Light ? "blue" : "green";
      const keptToken = mode === ThemeMode.Light ? "terminal-ansi-blue" : "terminal-ansi-green";
      const style = getComputedStyle(terminal.body());
      const background = AppearanceFixture.readColor(DefaultTheme.theme, mode, "terminal-background");
      const foreground = AppearanceFixture.readColor(DefaultTheme.theme, mode, "terminal-foreground");
      const selection = [AppearanceFixture.readColor(DefaultTheme.theme, mode, "terminal-selection"),
        AppearanceFixture.readColor(DefaultTheme.theme, mode, "terminal-selection-foreground")];

      expect([style.backgroundColor, style.color]).toEqual([background, foreground]);
      expect(low, "the runs under 4.5:1").toEqual([]);
      expect(getComputedStyle(terminal.spanOf(keptWord)).color).toBe(AppearanceFixture.readColor(DefaultTheme.theme, mode, keptToken));
      expect([inverse.color, inverse.backgroundColor]).toEqual([background, foreground]);
      expect(getComputedStyle(terminal.spanOf("FAIL")).fontWeight).toBe("700");
      expect([terminal.body(), terminal.spanOf("cube")].map(t => getComputedStyle(t, "::selection")).map(t => [t.backgroundColor, t.color]))
        .toEqual([terminal.body(), terminal.spanOf("cube")].map(() => selection));
    });

  it("lifts its runs' text again for the theme's new colors when the theme changes", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored, ThemeMode.Light);
    const light = getComputedStyle(terminal.spanOf("black")).color;
    AppearanceFixture.apply(DefaultTheme.theme, ThemeMode.Dark);
    await DomChangeFixture.untilAsync(() => {
      terminal.detectChanges();
      expect(getComputedStyle(terminal.spanOf("black")).color).not.toBe(light);
    });

    expect(terminal.contrastsBelow(4.5)).toEqual([]);
  });

  for (const way of ["the page's mode attribute", "the system's setting"])
    it(`lifts its runs' text again for the dark theme's colors when ${way} turns the kit's stylesheet dark`, async () => {
      const stylesheet = TestBed.createComponent(ThemeStylesheetHostComponent);
      stylesheet.detectChanges();
      const terminal = await TerminalOutputViewFixture.renderAsync(colored, ThemeMode.Light);
      AppearanceFixture.reset();
      await Promise.resolve();
      terminal.detectChanges();
      const light = getComputedStyle(terminal.spanOf("black")).color;
      const lightBackground = getComputedStyle(terminal.body()).backgroundColor;
      try {
        if (way === "the system's setting")
          await EmulatedMediaFixture.emulateAsync("prefers-color-scheme", "dark");
        else
          document.documentElement.setAttribute("data-nol-theme-mode", ThemeMode.Dark);
        await DomChangeFixture.untilAsync(() => {
          terminal.detectChanges();
          expect(getComputedStyle(terminal.body()).backgroundColor).not.toBe(lightBackground);
          expect(getComputedStyle(terminal.spanOf("black")).color).not.toBe(light);
          expect(terminal.contrastsBelow(4.5)).toEqual([]);
        });
      }
      finally {
        document.documentElement.removeAttribute("data-nol-theme-mode");
        await EmulatedMediaFixture.resetAsync();
        stylesheet.destroy();
      }
    });

  it("lifts its runs' text again for the dark terminal set when a dark terminal scope's class is added around it, and back when it's removed", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored, ThemeMode.Light);
    const scope = terminal.host();
    const light = getComputedStyle(terminal.spanOf("black")).color;
    const lightBackground = getComputedStyle(terminal.body()).backgroundColor;
    scope.classList.add("nol-terminal-dark");
    await DomChangeFixture.untilAsync(() => {
      terminal.detectChanges();
      expect(getComputedStyle(terminal.spanOf("black")).color).not.toBe(light);
    });
    const dark = [getComputedStyle(terminal.body()).backgroundColor, terminal.contrastsBelow(4.5)];
    scope.classList.remove("nol-terminal-dark");
    await DomChangeFixture.untilAsync(() => {
      terminal.detectChanges();
      expect(getComputedStyle(terminal.spanOf("black")).color).toBe(light);
    });

    expect(dark).toEqual([AppearanceFixture.readColor(DefaultTheme.theme, ThemeMode.Light, "terminal-dark-background"), []]);
    expect(getComputedStyle(terminal.body()).backgroundColor).toBe(lightBackground);
  });

  it("grows with its lines until its owner's height cap, then scrolls inside, open at its end", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored);
    const many = Array.from({ length: 40 }, (_, i) => new TerminalOutputLine(`line ${String(i)}`));
    terminal.change(many);
    const grown = terminal.body().getBoundingClientRect().height;
    terminal.change(many, 6);

    expect(grown).toBeGreaterThan(AppearanceFixture.toPixels(6));
    AppearanceFixture.expectPixels(terminal.body().getBoundingClientRect().height, AppearanceFixture.toPixels(6));
    expect([getComputedStyle(terminal.body()).overflowY, terminal.body().scrollHeight > terminal.body().clientHeight, terminal.isAtEnd()])
      .toEqual(["auto", true, true]);
  });

  it("follows new lines while scrolled to its end, and stays where its reader scrolled up to", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored);
    terminal.change(TerminalOutputViewFixture.numberedLines(40), 6);
    terminal.change(TerminalOutputViewFixture.numberedLines(50), 6);
    const followed = terminal.isAtEnd();
    terminal.body().scrollTop = 0;
    terminal.body().dispatchEvent(new Event("scroll"));
    terminal.change(TerminalOutputViewFixture.numberedLines(60), 6);

    expect([followed, terminal.body().scrollTop]).toEqual([true, 0]);
  });

  it("draws in the system's colors under forced colors, its runs and its selection too", async () => {
    const terminal = await TerminalOutputViewFixture.renderAsync(colored, "forced colors");
    const canvas = ForcedColorsFixture.resolve("Canvas");
    const canvasText = ForcedColorsFixture.resolve("CanvasText");
    const selected = getComputedStyle(terminal.spanOf("cube"), "::selection");
    const style = getComputedStyle(terminal.body());

    expect([style.backgroundColor, style.color]).toEqual([canvas, canvasText]);
    expect(["FAIL", "cube", "gray", "rgb"].map(t => getComputedStyle(terminal.spanOf(t)).color)).toEqual([canvasText, canvasText, canvasText, canvasText]);
    expect([selected.backgroundColor, selected.color]).toEqual([ForcedColorsFixture.resolve("Highlight"), ForcedColorsFixture.resolve("HighlightText")]);
  });
});

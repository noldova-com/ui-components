/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { DiffLinesComponent } from "../../../../src/app/components/diff-lines/diff-lines.component";
import { CodeTokenKind } from "../../../../src/app/enums/code-token-kind";
import { DiffFileStatus } from "../../../../src/app/enums/diff-file-status";
import { DiffLayout } from "../../../../src/app/enums/diff-layout";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import type { CodeLanguage } from "../../../../src/app/models/code-language";
import { CodeToken } from "../../../../src/app/models/code-token";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { DiffAddedLine } from "../../../../src/app/models/diff-added-line";
import { DiffBinary } from "../../../../src/app/models/diff-binary";
import { DiffCollapseLimit } from "../../../../src/app/models/diff-collapse-limit";
import type { DiffContent } from "../../../../src/app/models/diff-content";
import { DiffContextLine } from "../../../../src/app/models/diff-context-line";
import { DiffFile } from "../../../../src/app/models/diff-file";
import { DiffHunk } from "../../../../src/app/models/diff-hunk";
import { DiffHunks } from "../../../../src/app/models/diff-hunks";
import { DiffPending } from "../../../../src/app/models/diff-pending";
import { DiffReadFailure } from "../../../../src/app/models/diff-read-failure";
import { DiffRemovedLine } from "../../../../src/app/models/diff-removed-line";
import { CodeHighlighter } from "../../../../src/app/services/code-highlighter";
import { provideCodeHighlighting } from "../../../../src/app/services/provide-code-highlighting";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { ForcedColorsFixture } from "../../../fixtures/forced-colors.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

const long = "word ".repeat(200);
const firstHunk = new DiffHunk("h1", 10, 3, 10, 4, [
  new DiffContextLine(10, 10, "const a = 1;"),
  new DiffRemovedLine(11, "const b = 1;"),
  new DiffAddedLine(11, "const b = 2;"),
  new DiffAddedLine(12, "const c = 3;"),
  new DiffContextLine(12, 13, "return a;")
], "function read()");
const secondHunk = new DiffHunk("h2", 40, 1, 41, 1, [new DiffRemovedLine(40, "old();"), new DiffAddedLine(41, "next();")]);
const longHunk = new DiffHunk("h2", 40, 0, 41, 1, [new DiffAddedLine(41, long)]);
const fileOf = (content: DiffContent): DiffFile => new DiffFile("f1", "src/app.ts", null, DiffFileStatus.Modified, 3, 2, "TypeScript", content);

class InsetCase {
  public readonly name: string;
  public readonly layout: DiffLayout;
  public readonly isWrapped: boolean;
  public readonly direction: string;

  public constructor(layout: DiffLayout, isWrapped: boolean, direction: string) {
    this.name = `${layout}, ${isWrapped ? "wrapped" : "not wrapped"}, ${direction}`;
    this.layout = layout;
    this.isWrapped = isWrapped;
    this.direction = direction;
  }
}

@Component({
  imports: [DiffLinesComponent],
  template: `
    <div class="frame" [dir]="direction()">
      <nol-diff-lines [style.--nol-diff-lines-inset]="inset()" [file]="file()" label="src/app.ts" [layout]="layout()" [wrapped]="wrapped()" [collapseLimit]="collapseLimit()" [(revealed)]="revealed" />
    </div>
  `,
  styles: ".frame { display: flex; width: 400px; }"
})
class DiffLinesHostComponent {
  public readonly file: WritableSignal<DiffFile> = signal(fileOf(new DiffHunks([firstHunk, secondHunk])));
  public readonly direction: WritableSignal<string> = signal("ltr");
  public readonly inset: WritableSignal<string | null> = signal("40px");
  public readonly layout: WritableSignal<DiffLayout> = signal(DiffLayout.Unified);
  public readonly wrapped: WritableSignal<boolean> = signal(false);
  public readonly collapseLimit: WritableSignal<DiffCollapseLimit> = signal(DiffCollapseLimit.standard);
  public readonly revealed: WritableSignal<ReadonlySet<string>> = signal(new Set());
}

describe("DiffLinesComponent", () => {
  let fixture: ComponentFixture<DiffLinesHostComponent>;
  let host: DiffLinesHostComponent;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideCodeHighlighting()] }));

  afterEach(async () => {
    AppearanceFixture.reset();
    await ForcedColorsFixture.resetAsync();
  });

  async function renderAsync(change: (host: DiffLinesHostComponent) => void = () => undefined): Promise<void> {
    fixture = TestBed.createComponent(DiffLinesHostComponent);
    host = fixture.componentInstance;
    change(host);
    await fixture.whenStable();
  }

  async function changeAsync(change: () => void): Promise<void> {
    change();
    await fixture.whenStable();
  }

  const all = (selector: string): HTMLElement[] => DomFixture.all(DomFixture.host(fixture), selector);
  const find = (selector: string): HTMLElement => DomFixture.one(DomFixture.host(fixture), selector);
  const part = (): HTMLElement => find("nol-diff-lines");
  const cells = (): HTMLElement[] => all(".nol-diff-cell");
  const text = (target: Element): string => (target.textContent ?? "").replace(/\s+/g, " ").trim();
  const stops = (): number[] => cells().flatMap((t, index) => t.tabIndex === 0 ? [index] : []);
  const focused = (): number => cells().findIndex(t => t === document.activeElement);
  const press = (key: string, init: KeyboardEventInit = {}): boolean => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
    DomFixture.present(document.activeElement).dispatchEvent(event);
    return event.defaultPrevented;
  };
  const codeStart = (cell: HTMLElement): number => {
    const range = document.createRange();
    range.selectNodeContents(DomFixture.one(cell, ".nol-diff-code"));
    const box = range.getBoundingClientRect();
    return host.direction() === "rtl" ? box.right : box.left;
  };

  it("names itself and each group of changes, and shows only the lines, with no bar, header, range, number or comment target", async () => {
    await renderAsync();

    expect([part().getAttribute("role"), part().getAttribute("aria-label")]).toEqual(["group", "src/app.ts"]);
    expect(all(".nol-diff-hunk").map(t => [t.getAttribute("role"), t.getAttribute("aria-label")])).toEqual([["group", "Change 1 of 2"], ["group", "Change 2 of 2"]]);
    expect(all("button, .nol-diff-hunk-header, .nol-diff-number, .nol-diff-comment, [aria-keyshortcuts]")).toEqual([]);
    expect(cells().map(t => text(t))).toEqual([
      "Line 10 const a = 1;", "-Removed line 11 const b = 1;", "+Added line 11 const b = 2;", "+Added line 12 const c = 3;", "Line 13 return a;",
      "-Removed line 40 old();", "+Added line 41 next();"
    ]);
  });

  it("pairs each removed line with the line added in its place side by side, both sides as wide", async () => {
    await renderAsync(t => {
      t.layout.set(DiffLayout.SideBySide);
      t.wrapped.set(true);
    });
    const pairs = all(".nol-diff-pair").map(t => [...t.children].map(child => child.classList.contains("nol-diff-filler") ? null : text(child)));

    expect(pairs).toEqual([
      ["Line 10 const a = 1;", "Line 10 const a = 1;"], ["-Removed line 11 const b = 1;", "+Added line 11 const b = 2;"], [null, "+Added line 12 const c = 3;"],
      ["Line 12 return a;", "Line 13 return a;"], ["-Removed line 40 old();", "+Added line 41 next();"]
    ]);
  });

  describe("at the inset its owner gives", () => {
    const cases = [DiffLayout.Unified, DiffLayout.SideBySide].flatMap(layout => [false, true].flatMap(wrapped => ["ltr", "rtl"].map(t => new InsetCase(layout, wrapped, t))));

    it.each(cases)("draws each changed line from edge to edge, starts its text there and its sign before it: $name", async ({ layout, isWrapped, direction }) => {
      AppearanceFixture.apply();
      await renderAsync(t => {
        t.layout.set(layout);
        t.wrapped.set(isWrapped);
        t.direction.set(direction);
      });
      const frame = part().getBoundingClientRect();
      const [start, sign] = direction === "rtl" ? [frame.right, -1] : [frame.left, 1];
      const rows = all(layout === DiffLayout.SideBySide ? ".nol-diff-pair" : ".nol-diff-cell").map(t => t.getBoundingClientRect());
      const firsts = layout === DiffLayout.SideBySide ? all(".nol-diff-pair > .nol-diff-cell:first-child") : cells();

      expect(rows.map(t => [t.left, t.right])).toEqual(rows.map(() => [frame.left, frame.right]));
      expect(firsts.length).toBeGreaterThan(3);
      for (const cell of firsts) {
        const mark = DomFixture.one(cell, ".nol-diff-sign").getBoundingClientRect();
        AppearanceFixture.expectPixels((codeStart(cell) - start) * sign, 40);
        AppearanceFixture.expectPixels(((direction === "rtl" ? mark.left : mark.right) - start) * sign, 40);
      }
    });

    it.each(["ltr", "rtl"].flatMap(direction => ["0px", "0.25rem"].map(t => [t, direction] as const)))("keeps the sign's room at an inset of %s, %s, and its notes at the text", async (inset, direction) => {
      AppearanceFixture.apply();
      await renderAsync(t => {
        t.inset.set(inset);
        t.direction.set(direction);
      });
      const frame = part().getBoundingClientRect();
      const [start, side] = direction === "rtl" ? [frame.right, -1] : [frame.left, 1];
      const changed = DomFixture.one(DomFixture.host(fixture), ".nol-diff-cell-added");
      const glyph = document.createRange();
      glyph.selectNodeContents(DomFixture.one(changed, ".nol-diff-sign"));
      const sign = glyph.getBoundingClientRect();
      const offsets = [sign.left, sign.right].map(t => (t - start) * side).sort((a, b) => a - b);
      const textStart = (codeStart(changed) - start) * side;
      await changeAsync(() => host.file.set(fileOf(new DiffReadFailure("The file couldn't be read."))));

      expect(sign.width).toBeGreaterThan(4);
      expect(DomFixture.at(offsets, 0)).toBeGreaterThanOrEqual(-0.01);
      AppearanceFixture.expectPixels(textStart - DomFixture.at(offsets, 1), AppearanceFixture.toPixels(0.25));
      AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(find(".nol-diff-note")).paddingInlineStart), textStart);
    });

    it("starts its notes there too, and at 1.25rem when the owner gives none", async () => {
      AppearanceFixture.apply();
      await renderAsync(t => t.file.set(fileOf(new DiffReadFailure("The file couldn't be read."))));
      const given = getComputedStyle(find(".nol-diff-note")).paddingInlineStart;
      await changeAsync(() => host.inset.set(null));

      expect(given).toBe("40px");
      AppearanceFixture.expectRem(getComputedStyle(find(".nol-diff-note")).paddingInlineStart, 1.25);
    });
  });

  it("tints its changed lines and leaves a gap of 0.5rem between two groups, in light and dark", async () => {
    for (const mode of [ThemeMode.Light, ThemeMode.Dark]) {
      AppearanceFixture.apply(DefaultTheme.theme, mode);
      await renderAsync();
      const [first, second] = all(".nol-diff-hunk").map(t => t.getBoundingClientRect());
      const ground = cells().map(t => getComputedStyle(t).backgroundColor);
      const probe = (name: string): string => ForcedColorsFixture.resolve(`var(${name})`);

      AppearanceFixture.expectPixels(DomFixture.present(second).top - DomFixture.present(first).bottom, AppearanceFixture.toPixels(0.5));
      expect(ground).toEqual(["rgba(0, 0, 0, 0)", probe("--nol-removed-background"), probe("--nol-added-background"), probe("--nol-added-background"), "rgba(0, 0, 0, 0)",
        probe("--nol-removed-background"), probe("--nol-added-background")]);
      fixture.destroy();
    }
  });

  it("scrolls every group sideways as one, the backgrounds as wide as the longest line, and wraps long lines inside itself when wrapped", async () => {
    await renderAsync(t => t.file.set(fileOf(new DiffHunks([firstHunk, longHunk]))));
    const widths = new Set(cells().map(t => t.getBoundingClientRect().width));
    const scrolled = [part().getBoundingClientRect().width, part().scrollWidth > 400, widths.size, Math.abs([...widths].reduce((a, b) => a + b, 0) - part().scrollWidth) < 1];
    const vertical = part().scrollHeight - part().clientHeight;
    await changeAsync(() => host.wrapped.set(true));

    expect([scrolled, vertical]).toEqual([[400, true, 1, true], 0]);
    expect([part().scrollWidth, new Set(cells().map(t => t.getBoundingClientRect().width))]).toEqual([400, new Set([400])]);
  });

  it("is one Tab stop for the whole file, moves through all its groups with the arrow keys, Home and End, and leaves the other keys alone", async () => {
    await renderAsync();
    const before = stops();
    DomFixture.at(cells(), 4).focus();
    const moved = ["ArrowDown", "ArrowUp", "End", "Home"].map(t => [press(t), focused(), stops()]);
    const left = [press("ArrowUp"), press("Escape"), press("Enter"), press("Enter", { shiftKey: true }), press("ArrowDown", { altKey: true }), press("ArrowDown", { shiftKey: true })];

    expect(before).toEqual([0]);
    expect(moved).toEqual([[true, 5, [5]], [true, 4, [4]], [true, 6, [6]], [true, 0, [0]]]);
    expect([left, focused()]).toEqual([[false, false, false, false, false, false], 0]);
  });

  it("keeps one Tab stop when its owner gives it new content or another layout", async () => {
    await renderAsync();
    DomFixture.at(cells(), 6).focus();
    await changeAsync(() => host.file.set(fileOf(new DiffHunks([firstHunk]))));
    const fewer = stops().length;
    await changeAsync(() => host.layout.set(DiffLayout.SideBySide));

    expect([fewer, stops().length]).toEqual([1, 1]);
  });

  it("holds a file over its limit behind Load diff, which shows its lines, tells its owner and passes its focus to the first line", async () => {
    await renderAsync(t => t.collapseLimit.set(new DiffCollapseLimit(1, 1000)));
    const held = [text(find(".nol-diff-held")), cells().length, [...host.revealed()]];
    find(".nol-diff-load").focus();
    find(".nol-diff-load").click();
    await fixture.whenStable();

    expect(held).toEqual(["This file's changes are large, so they're hidden until you load them.Load diff", 0, []]);
    expect([all(".nol-diff-held").length, cells().length, [...host.revealed()], focused()]).toEqual([0, 7, ["f1"], 0]);
  });

  it("holds the next large file its owner shows in the same place, at once or after a loading note, and keeps a loaded file open when it is refreshed", async () => {
    const [first, second] = ["f1", "f2"].map(t => new DiffFile(t, `${t}.ts`, null, DiffFileStatus.Modified, 3, 2, "TypeScript", new DiffHunks([firstHunk])));
    const pending = new DiffFile("f2", "f2.ts", null, DiffFileStatus.Modified, 3, 2, "TypeScript", new DiffPending());
    const refreshed = new DiffFile("f1", "f1.ts", null, DiffFileStatus.Modified, 1, 1, "TypeScript", new DiffHunks([secondHunk]));
    const shown = signal(DomFixture.present(first));
    @Component({
      imports: [DiffLinesComponent],
      template: `<nol-diff-lines [file]="shown()" label="lines" [collapseLimit]="limit" />`
    })
    class UnboundHostComponent {
      protected readonly shown: WritableSignal<DiffFile> = shown;
      protected readonly limit: DiffCollapseLimit = new DiffCollapseLimit(1, 1000);
    }
    const unbound = TestBed.createComponent(UnboundHostComponent);
    const element = DomFixture.host(unbound);
    const linesAsync = async (file: DiffFile): Promise<number> => {
      shown.set(file);
      await unbound.whenStable();
      return DomFixture.all(element, ".nol-diff-cell").length;
    };
    await unbound.whenStable();
    DomFixture.one(element, ".nol-diff-load").click();

    expect(await linesAsync(DomFixture.present(first))).toBe(5);
    expect([await linesAsync(refreshed), await linesAsync(DomFixture.present(second)), DomFixture.all(element, ".nol-diff-load").length]).toEqual([2, 0, 1]);
    expect([await linesAsync(pending), await linesAsync(DomFixture.present(second)), await linesAsync(DomFixture.present(first))]).toEqual([0, 0, 5]);
  });

  it("shows a large file its owner has already loaded, and holds it again once the owner takes that back", async () => {
    await renderAsync(t => {
      t.collapseLimit.set(new DiffCollapseLimit(1, 1000));
      t.revealed.set(new Set(["f1"]));
    });
    const loaded = cells().length;
    await changeAsync(() => host.revealed.set(new Set()));

    expect([loaded, cells().length, all(".nol-diff-load").length]).toEqual([7, 0, 1]);
  });

  describe("colors its code", () => {
    const rangesOf = (name: string): readonly string[] => [...CSS.highlights.get(name) ?? []].filter(t => part().contains(t.startContainer))
      .map(t => String(t.startContainer.textContent?.slice(t.startOffset, t.endOffset)));
    const wordsOf = (code: string, kind: CodeTokenKind): readonly CodeToken[] => [...code.matchAll(/\w+/g)].map(t => new CodeToken(t.index, t[0], kind));
    const kindOf = (language: CodeLanguage): CodeTokenKind => language.id === "typescript" ? CodeTokenKind.Keyword : CodeTokenKind.Comment;
    const inLanguage = (language: string | null): DiffFile => new DiffFile("f1", "src/app", null, DiffFileStatus.Modified, 1, 1, language, new DiffHunks([secondHunk]));
    const colors = (): readonly (readonly string[])[] => [rangesOf("nol-code-keyword"), rangesOf("nol-code-comment")];

    it("anew when the file's language changes, and not at all without one, with the same lines", async () => {
      const highlighter = TestBed.inject(CodeHighlighter);
      vi.spyOn(highlighter, "tokens").mockImplementation((code, language) => wordsOf(code, kindOf(language)));
      await renderAsync(t => t.file.set(inLanguage("TypeScript")));
      const first = colors();
      await changeAsync(() => host.file.set(inLanguage("Python")));
      const second = colors();
      await changeAsync(() => host.file.set(inLanguage(null)));

      expect([first, second, colors()]).toEqual([[["old", "next"], []], [[], ["old", "next"]], [[], []]]);
    });

    it.each(["Python", null])("never in the language it had when that one's reading ends after the change to %s", async next => {
      const highlighter = TestBed.inject(CodeHighlighter);
      const late: (() => void)[] = [];
      vi.spyOn(highlighter, "tokens").mockImplementation((code, language) => language.id === "typescript" ? undefined : wordsOf(code, kindOf(language)));
      const readingAsync = vi.spyOn(highlighter, "tokensAsync").mockImplementation((code, language) => new Promise(resolve => {
        late.push(() => resolve(wordsOf(code, kindOf(language))));
      }));
      await renderAsync(t => t.file.set(inLanguage("TypeScript")));
      await changeAsync(() => host.file.set(inLanguage(next)));
      late.forEach(t => t());
      await Promise.all(readingAsync.mock.results.map(t => t.value));
      await fixture.whenStable();

      expect(readingAsync.mock.calls.map(([, , reading]) => reading.aborted)).toEqual([true, true]);
      expect(colors()).toEqual([[], next === null ? [] : ["old", "next"]]);
    });

    it("marks the characters that differ only while a line has its pair, also when a new hunk has the same line alone", async () => {
      const [removed, added] = [new DiffRemovedLine(1, "const value = 1;"), new DiffAddedLine(1, "const value = 2;")];
      const marks = (): readonly (readonly string[])[] => [rangesOf("nol-diff-removed-change"), rangesOf("nol-diff-added-change")];
      await renderAsync(t => t.file.set(fileOf(new DiffHunks([new DiffHunk("h1", 1, 1, 1, 1, [removed, added])]))));
      const paired = marks();
      await changeAsync(() => host.file.set(fileOf(new DiffHunks([new DiffHunk("h1", 1, 1, 1, 0, [removed])]))));
      const removedAlone = marks();
      await changeAsync(() => host.file.set(fileOf(new DiffHunks([new DiffHunk("h1", 1, 0, 1, 1, [added])]))));

      expect([paired, removedAlone, marks()]).toEqual([[["1"], ["2"]], [[], []], [[], []]]);
    });
  });

  it("shows a binary file's message and its detail, and an unreadable file's reason", async () => {
    await renderAsync(t => t.file.set(fileOf(new DiffBinary("logo.png is a binary file, so there's no text to compare.", "binary, changed", "Size: 12.4 KB → 13.1 KB."))));
    const binary = all(".nol-diff-note").map(t => text(t));
    const [message, detail] = all(".nol-diff-note").map(t => t.getBoundingClientRect());
    await changeAsync(() => host.file.set(fileOf(new DiffReadFailure("The file couldn't be read."))));

    expect(binary).toEqual(["logo.png is a binary file, so there's no text to compare.", "Size: 12.4 KB → 13.1 KB."]);
    expect(DomFixture.present(detail).top).toBe(DomFixture.present(message).bottom);
    expect([all(".nol-diff-note").map(t => text(t)), cells().length]).toEqual([["The file couldn't be read."], 0]);
  });

  it("keeps a line empty for a file that is loading and shows a spinner in it after a second, named for screen readers", async () => {
    const time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    await renderAsync(t => t.file.set(fileOf(new DiffPending())));
    const early = all("nol-spinner").length;
    await changeAsync(() => time.advance(1000));

    expect([early, all("nol-spinner").length, text(find(".nol-diff-note-name"))]).toEqual([0, 1, "Loading this file's changes…"]);
  });

  it("lets its backgrounds give way to its signs in forced colors, and draws the focus with a 2px outline", async () => {
    AppearanceFixture.apply();
    await renderAsync();
    await ForcedColorsFixture.activateAsync();
    DomFixture.at(cells(), 1).setAttribute("data-nol-state", "Focus");
    const [canvas, canvasText] = ["Canvas", "CanvasText"].map(t => ForcedColorsFixture.resolve(t));
    const changed = all(".nol-diff-cell-changed");
    const shown = changed.map(t => [getComputedStyle(t).backgroundColor, getComputedStyle(DomFixture.one(t, ".nol-diff-sign")).color]);
    const outline = getComputedStyle(DomFixture.at(cells(), 1));
    const drawn = [outline.outlineStyle, outline.outlineWidth];
    await ForcedColorsFixture.resetAsync();

    expect(shown).toEqual(changed.map(() => [canvas, canvasText]));
    expect(drawn).toEqual(["solid", "2px"]);
  });
});

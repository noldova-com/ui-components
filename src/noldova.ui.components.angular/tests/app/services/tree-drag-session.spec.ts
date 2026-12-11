/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { ThemeMode } from "../../../src/app/enums/theme-mode";
import { ClockTokens } from "../../../src/app/models/clock-tokens";
import { DragGesture } from "../../../src/app/models/drag-gesture";
import { TreeMove } from "../../../src/app/models/tree-move";
import { TreeNode } from "../../../src/app/models/tree.node";
import { AppearanceFixture } from "../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../fixtures/dom.fixture";
import { MovableTreeHostComponent } from "../../fixtures/movable-tree-host.component";
import { TestTimeSource } from "../../fixtures/test-time-source";
import { TreeHarness } from "../../fixtures/tree-harness.fixture";

describe("TreeDragSession", () => {
  let fixture: ComponentFixture<MovableTreeHostComponent>;
  let host: MovableTreeHostComponent;
  let tree: TreeHarness;

  async function renderAsync(theme = AppearanceFixture.themes[0], mode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(theme, mode);
    fixture = TestBed.createComponent(MovableTreeHostComponent);
    host = fixture.componentInstance;
    tree = new TreeHarness(fixture);
    await fixture.whenStable();
  }

  async function renderOnSourceAsync(): Promise<TestTimeSource> {
    const source = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: source }] });
    await renderAsync();
    return source;
  }

  const root = (): HTMLElement => tree.root;
  const items = (): HTMLElement[] => tree.items();
  const row = (label: string): HTMLElement => tree.row(label);
  const line = (): HTMLElement | null => tree.line;
  const ghost = (): HTMLElement | null => tree.ghost;
  const gap = (): number => tree.gap;
  const moves = (): readonly TreeMove[] => tree.moves;
  const yAt = (label: string, fraction: number): number => tree.yAt(label, fraction);
  const pointer = (type: string, target: EventTarget, y: number, button: number = 0): void => tree.pointer(type, target, y, button);
  const dragAsync = (from: string, to: string, fraction: number, release: boolean = true): Promise<void> => tree.dragAsync(from, to, fraction, release);
  const press = (target: HTMLElement, key: string, modifiers?: KeyboardEventInit): boolean => tree.press(target, key, modifiers);
  const escape = (): boolean => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

  afterEach(() => AppearanceFixture.reset());

  it("drags a row by its ghost, dims the row, draws a drop line before or after the row under the pointer or outlines a branch to drop into, and moves it on release", async () => {
    await renderAsync();
    pointer("pointerdown", row("Notes"), yAt("Notes", 0.5));
    pointer("pointermove", row("Notes"), yAt("Notes", 0.5) + DragGesture.threshold - 1);
    await fixture.whenStable();
    const beforeThreshold = [ghost(), row("Notes").classList.contains("nol-tree-row-dragging")];

    await dragAsync("Notes", "Trash", 0.9, false);
    const after = [ghost()?.querySelector(".nol-tree-label")?.textContent, !Object.isNull(line()), row("Notes").classList.contains("nol-tree-row-dragging")];
    pointer("pointermove", row("Readme"), yAt("Readme", 0.5));
    await fixture.whenStable();
    const into = [line(), row("Readme").classList.contains("nol-tree-row-drop")];
    pointer("pointermove", row("Source"), yAt("Source", 0.5));
    await fixture.whenStable();
    const intoBranch = [line(), row("Source").classList.contains("nol-tree-row-drop")];
    pointer("pointermove", row("Readme"), yAt("Readme", 0.1));
    await fixture.whenStable();
    pointer("pointerup", row("Readme"), yAt("Readme", 0.1));
    await fixture.whenStable();

    expect(beforeThreshold).toEqual([null, false]);
    expect(after).toEqual(["Notes", true, true]);
    expect([!Object.isNull(into[0]), into[1]]).toEqual([true, false]);
    expect([intoBranch[0], intoBranch[1]]).toEqual([null, true]);
    expect([moves(), ghost(), line(), row("Notes").classList.contains("nol-tree-row-dragging")])
      .toEqual([[new TreeMove("notes", "project", 1)], null, null, false]);
  });

  it("shows no line or outline where a row would land on itself or its own descendants, and drops nothing there", async () => {
    await renderAsync();

    await dragAsync("Project", "Source", 0.5, false);
    const insideBranch = [line(), row("Source").classList.contains("nol-tree-row-drop")];
    pointer("pointermove", row("Readme"), yAt("Readme", 0.9));
    pointer("pointermove", row("Project"), yAt("Project", 0.5));
    await fixture.whenStable();
    const onItself = [line(), row("Project").classList.contains("nol-tree-row-drop")];
    pointer("pointerup", row("Project"), yAt("Project", 0.5));
    await fixture.whenStable();
    await dragAsync("Notes", "Notes", 0.9);

    expect([insideBranch, onItself, moves()]).toEqual([[null, false], [null, false], []]);
  });

  it("ends a drag with Escape, a lost window focus, a cancelled pointer, a lost capture, a move with no button pressed or a release outside the rows, and leaves other keys and other buttons alone", async () => {
    await renderAsync();
    const shownAsync = async (): Promise<(HTMLElement | null)[]> => {
      await fixture.whenStable();
      return [ghost(), line()];
    };

    await dragAsync("Notes", "Trash", 0.9, false);
    const other = document.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true }));
    const stillDragging = !Object.isNull(ghost());
    const escaped = escape();
    const afterEscape = await shownAsync();
    await dragAsync("Notes", "Trash", 0.9, false);
    window.dispatchEvent(new Event("blur"));
    const afterBlur = await shownAsync();
    await dragAsync("Notes", "Trash", 0.9, false);
    document.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, bubbles: true }));
    const afterCancel = await shownAsync();
    await dragAsync("Notes", "Trash", 0.9, false);
    document.documentElement.dispatchEvent(new PointerEvent("lostpointercapture", { pointerId: 1 }));
    const afterLostCapture = await shownAsync();
    await dragAsync("Notes", "Trash", 0.9, false);
    document.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, buttons: 0, bubbles: true }));
    const afterUnpressedMove = await shownAsync();
    await dragAsync("Notes", "Trash", 0.9, false);
    const below = root().getBoundingClientRect().bottom + 20;
    pointer("pointermove", document.body, below);
    const outside = (await shownAsync()).map(t => !Object.isNull(t));
    pointer("pointerup", document.body, below);
    const afterRelease = await shownAsync();
    const idleEscape = escape();
    pointer("pointerdown", row("Notes"), yAt("Notes", 0.5), 2);
    pointer("pointermove", row("Trash"), yAt("Trash", 0.9));

    expect([other, stillDragging, escaped, afterEscape, afterBlur, afterCancel, afterLostCapture, afterUnpressedMove, outside, afterRelease, idleEscape, ghost(), moves()])
      .toEqual([true, true, false, [null, null], [null, null], [null, null], [null, null], [null, null], [true, false], [null, null], true, null, []]);
  });

  it("ends a drag when the tree goes away, so the keys and the pointer are the page's again", async () => {
    await renderAsync();
    await dragAsync("Notes", "Trash", 0.9, false);

    fixture.destroy();

    expect(escape()).toBe(true);
  });

  it("reads the zoom on a tick only while a drag lasts, and stops the tick however the drag ends", async () => {
    const source = await renderOnSourceAsync();
    const ends: (() => void)[] = [
      () => pointer("pointerup", row("Readme"), yAt("Readme", 0.5)),
      () => escape(),
      () => document.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1, bubbles: true })),
      () => window.dispatchEvent(new Event("blur")),
      () => pointer("pointerdown", row("Trash"), yAt("Trash", 0.5)),
      () => fixture.destroy()
    ];
    const timers: number[][] = [];

    for (const end of ends) {
      const idle = source.timerCount;
      await dragAsync("Notes", "Readme", 0.5, false);
      const resting = source.timerCount;
      end();
      source.advance(0);
      timers.push([idle, resting, source.timerCount]);
    }

    expect(timers).toEqual(ends.map(() => [0, 1, 0]));
  });

  it("moves nothing while the tree is not movable", async () => {
    await renderAsync();
    host.movable.set(false);
    await fixture.whenStable();

    await dragAsync("Notes", "Trash", 0.9);
    const pressed = press(row("Notes"), "ArrowUp");
    row("Notes").click();

    expect([ghost(), line(), moves(), pressed, host.activations, root().querySelector(".nol-tree-movable")]).toEqual([null, null, [], false, ["notes"], null]);
  });

  it("chooses a row clicked without dragging, and swallows the click that ends a drag on the same row", async () => {
    const source = await renderOnSourceAsync();
    pointer("pointerdown", row("Notes"), yAt("Notes", 0.5));
    pointer("pointerup", row("Notes"), yAt("Notes", 0.5));
    row("Notes").click();
    await dragAsync("Notes", "Notes", 0.5);
    row("Notes").click();
    source.advance(1);
    row("Notes").click();

    expect(host.activations).toEqual(["notes", "notes"]);
  });

  it("leaves no click swallowed when the tree goes away right after a drag ended on a time source that never advanced", async () => {
    await renderOnSourceAsync();
    const outside = document.createElement("button");
    const clicks: number[] = [];
    outside.addEventListener("click", () => clicks.push(1));
    document.body.append(outside);

    await dragAsync("Notes", "Notes", 0.5);
    fixture.destroy();
    outside.click();
    outside.remove();

    expect(clicks).toEqual([1]);
  });

  it("opens a closed branch the pointer rests on after half a second, and not when the pointer moves on first", async () => {
    const source = await renderOnSourceAsync();

    await dragAsync("Notes", "Source", 0.5, false);
    source.advance(499);
    const early = row("Source").getAttribute("aria-expanded");
    pointer("pointermove", row("Source"), yAt("Source", 0.95));
    source.advance(1);
    await fixture.whenStable();
    const opened = row("Source").getAttribute("aria-expanded");
    const landing = tree.shownLine().getBoundingClientRect();
    pointer("pointerup", row("Source"), yAt("Source", 0.95));
    await fixture.whenStable();
    source.advance(1);
    const dropped = moves();
    row("Source").click();
    await fixture.whenStable();
    await dragAsync("Notes", "Source", 0.5, false);
    pointer("pointermove", row("Trash"), yAt("Trash", 0.9));
    source.advance(600);
    await fixture.whenStable();

    expect([early, opened, row("Source").getAttribute("aria-expanded")]).toEqual(["false", "true", "false"]);
    expect(dropped).toEqual([new TreeMove("notes", "source", 0)]);
    expect(landing.top + landing.height / 2).toBeCloseTo(row("Source").getBoundingClientRect().bottom + gap() / 2, 0);
  });

  it("draws the drop line in the middle of each row's own gap, and takes a pointer in the middle of a wide gap to the row above it", async () => {
    await renderAsync();
    host.nodes.set([new TreeNode("a", "A"), new TreeNode("b", "B").withSpacing(null, "1.5rem"), new TreeNode("c", "C"), new TreeNode("d", "D")]);
    await fixture.whenStable();
    function lineMiddle(): number {
      const box = tree.shownLine().getBoundingClientRect();
      return box.top + box.height / 2;
    }
    const wide = tree.gapBelow("B");
    const narrow = tree.gapBelow("A");

    await dragAsync("D", "B", 0.9, false);
    const afterWide = lineMiddle();
    pointer("pointermove", row("C"), yAt("C", 0.1));
    await fixture.whenStable();
    const beforeC = lineMiddle();
    pointer("pointermove", row("B"), yAt("B", 0.1));
    await fixture.whenStable();
    const beforeB = lineMiddle();
    const inGap = row("B").getBoundingClientRect().bottom + wide / 2;
    pointer("pointermove", root(), inGap);
    await fixture.whenStable();
    const inWideGap = lineMiddle();
    pointer("pointerup", root(), inGap);
    await fixture.whenStable();

    expect(wide).toBeGreaterThan(narrow * 2);
    expect(afterWide).toBeCloseTo(row("B").getBoundingClientRect().bottom + wide / 2, 0);
    expect(beforeC).toBeCloseTo(afterWide, 0);
    expect(beforeB).toBeCloseTo(row("A").getBoundingClientRect().bottom + narrow / 2, 0);
    expect(inWideGap).toBeCloseTo(afterWide, 0);
    expect(moves()).toEqual([new TreeMove("d", null, 2)]);
  });

  it("takes a pointer in a gap taller than its rows to the nearer of the gap's two rows, and finds no row for a pointer beside the tree", async () => {
    await renderAsync();
    host.nodes.set([new TreeNode("a", "A"), new TreeNode("b", "B").withSpacing(null, "3rem"), new TreeNode("c", "C"), new TreeNode("d", "D")]);
    const frame = DomFixture.one(root(), ".frame");
    frame.style.width = "12rem";
    await fixture.whenStable();
    function lineMiddle(): number {
      const box = tree.shownLine().getBoundingClientRect();
      return box.top + box.height / 2;
    }
    const wide = tree.gapBelow("B");
    const middle = row("B").getBoundingClientRect().bottom + wide / 2;

    await dragAsync("D", "A", 0.5, false);
    pointer("pointermove", root(), row("B").getBoundingClientRect().bottom + 2);
    await fixture.whenStable();
    const justBelowB = lineMiddle();
    const besideX = frame.getBoundingClientRect().right + 16;
    root().dispatchEvent(new PointerEvent("pointermove", { bubbles: true, buttons: 1, pointerId: 1, clientX: besideX, clientY: middle }));
    await fixture.whenStable();
    const beside = line();
    const justAboveC = row("C").getBoundingClientRect().top - 2;
    pointer("pointermove", root(), justAboveC);
    await fixture.whenStable();
    const aboveC = lineMiddle();
    pointer("pointerup", root(), justAboveC);
    await fixture.whenStable();

    expect(wide).toBeGreaterThan(row("B").getBoundingClientRect().height);
    expect(justBelowB).toBeCloseTo(middle, 0);
    expect(beside).toBeNull();
    expect(aboveC).toBeCloseTo(middle, 0);
    expect(moves()).toEqual([new TreeMove("d", null, 2)]);
  });

  it("finds no row for a pointer beyond the last row's reach, nor beside a lone row, and drops nothing there", async () => {
    await renderAsync();
    await dragAsync("Notes", "Trash", 0.5, false);
    const farBelow = row("Trash").getBoundingClientRect().bottom + gap() * 8;
    pointer("pointermove", root(), farBelow);
    await fixture.whenStable();
    const belowAll = [line(), row("Trash").classList.contains("nol-tree-row-drop")];
    pointer("pointerup", root(), farBelow);
    await fixture.whenStable();
    host.nodes.set([new TreeNode("only", "Only")]);
    DomFixture.one(root(), ".frame").style.paddingBlock = "2rem";
    await fixture.whenStable();
    const only = row("Only").getBoundingClientRect();

    pointer("pointerdown", row("Only"), yAt("Only", 0.5));
    pointer("pointermove", row("Only"), yAt("Only", 0.5) + DragGesture.threshold + 1);
    pointer("pointermove", root(), only.top - 2);
    await fixture.whenStable();
    const aboveLone = line();
    pointer("pointermove", root(), only.bottom + 2);
    await fixture.whenStable();
    const belowLone = line();
    pointer("pointerup", root(), only.bottom + 2);
    await fixture.whenStable();

    expect([belowAll, aboveLone, belowLone, moves()]).toEqual([[null, false], null, null, []]);
  });

  it("does nothing when the drag ended before the branch the pointer rested on had opened", async () => {
    const source = await renderOnSourceAsync();

    await dragAsync("Notes", "Source", 0.5, false);
    source.advance(500);
    escape();
    await fixture.whenStable();

    expect([row("Source").getAttribute("aria-expanded"), line(), ghost(), moves()]).toEqual(["true", null, null, []]);
  });

  it("scrolls the tree's scrolling area while the pointer is near its top or bottom edge, and stops when it leaves the edge or the drag ends", async () => {
    const source = await renderOnSourceAsync();
    host.nodes.set(Array.from({ length: 20 }, (_, index) => new TreeNode(`row${index}`, `Row ${index}`)));
    host.height.set("6rem");
    await fixture.whenStable();
    const frame = DomFixture.one(root(), ".frame");
    const edge = frame.getBoundingClientRect().bottom - 1;
    const rowUnder = (y: number): HTMLElement => DomFixture.present(items().find(t => t.getBoundingClientRect().top <= y && t.getBoundingClientRect().bottom >= y));

    pointer("pointerdown", row("Row 0"), yAt("Row 0", 0.5));
    pointer("pointermove", row("Row 0"), yAt("Row 0", 0.5) + DragGesture.threshold + 1);
    pointer("pointermove", rowUnder(edge), edge);
    source.advance(64);
    const down = frame.scrollTop;
    pointer("pointermove", rowUnder(edge), edge - 1);
    source.advance(64);
    const sameEdge = frame.scrollTop;
    const middle = frame.getBoundingClientRect().top + frame.getBoundingClientRect().height / 2;
    pointer("pointermove", rowUnder(middle), middle);
    source.advance(64);
    const stopped = frame.scrollTop;
    const top = frame.getBoundingClientRect().top + 1;
    pointer("pointermove", rowUnder(top), top);
    source.advance(64);
    const up = frame.scrollTop;
    pointer("pointerup", rowUnder(top), top);
    source.advance(64);

    expect([down > 0, sameEdge > down, stopped === sameEdge, up < stopped, frame.scrollTop === up]).toEqual([true, true, true, true, true]);
  });

  it("moves the dragged row where it is released and keeps its focus, opening a closed branch the row went into", async () => {
    await renderAsync();
    host.applying.set(true);

    await dragAsync("Notes", "Source", 0.5);

    expect(moves()).toEqual([new TreeMove("notes", "source", 1)]);
    expect([row("Source").getAttribute("aria-expanded"), document.activeElement === row("Notes")]).toEqual(["true", true]);
  });

  it("follows the pointer with its target while the area scrolls under a pointer that does not move", async () => {
    const source = await renderOnSourceAsync();
    host.nodes.set(Array.from({ length: 20 }, (_, index) => new TreeNode(`row${index}`, `Row ${index}`)));
    host.height.set("6rem");
    host.applying.set(true);
    await fixture.whenStable();
    const frame = DomFixture.one(root(), ".frame");
    const edge = frame.getBoundingClientRect().bottom - 1;
    const rowUnder = (): HTMLElement => DomFixture.present(document.elementsFromPoint(root().getBoundingClientRect().left + 24, edge).find((t): t is HTMLElement => t instanceof HTMLElement && t.matches("[role=treeitem]")));

    pointer("pointerdown", row("Row 0"), yAt("Row 0", 0.5));
    pointer("pointermove", row("Row 0"), yAt("Row 0", 0.5) + DragGesture.threshold + 1);
    pointer("pointermove", rowUnder(), edge);
    source.advance(400);
    await fixture.whenStable();
    const under = Number(rowUnder().querySelector(".nol-tree-label")?.textContent?.replace("Row ", String.empty));
    const lineTop = tree.shownLine().getBoundingClientRect().top;
    pointer("pointerup", rowUnder(), edge);
    source.advance(1);

    expect(frame.scrollTop).toBeGreaterThan(0);
    expect(lineTop).toBeLessThanOrEqual(frame.getBoundingClientRect().bottom);
    expect(host.moves.map(t => t.index)).toEqual([expect.toSatisfy((index: number) => index >= under - 1 && index <= under)]);
  });

  it("keeps the line inside the area and drops after the row at its top while it scrolls up", async () => {
    const source = await renderOnSourceAsync();
    host.nodes.set(Array.from({ length: 20 }, (_, index) => new TreeNode(`row${index}`, `Row ${index}`)));
    host.height.set("6rem");
    host.applying.set(true);
    await fixture.whenStable();
    const frame = DomFixture.one(root(), ".frame");
    frame.scrollTop = frame.scrollHeight;
    await fixture.whenStable();
    const edge = frame.getBoundingClientRect().top + 1;
    const rowUnder = (): HTMLElement => DomFixture.present(document.elementsFromPoint(root().getBoundingClientRect().left + 24, edge).find((t): t is HTMLElement => t instanceof HTMLElement && t.matches("[role=treeitem]")));

    pointer("pointerdown", row("Row 19"), yAt("Row 19", 0.5));
    pointer("pointermove", row("Row 19"), yAt("Row 19", 0.5) - DragGesture.threshold - 1);
    pointer("pointermove", rowUnder(), edge);
    source.advance(400);
    await fixture.whenStable();
    const under = Number(rowUnder().querySelector(".nol-tree-label")?.textContent?.replace("Row ", String.empty));
    const lineTop = tree.shownLine().getBoundingClientRect().top;
    pointer("pointerup", rowUnder(), edge);
    source.advance(1);

    expect(frame.scrollTop).toBeLessThan(frame.scrollHeight - frame.clientHeight);
    expect(lineTop).toBeGreaterThanOrEqual(frame.getBoundingClientRect().top);
    expect(host.moves.map(t => t.index)).toEqual([expect.toSatisfy((index: number) => index >= under && index <= under + 1)]);
  });

  for (const mode of AppearanceFixture.modes)
    for (const theme of AppearanceFixture.themes)
      it(`draws the ghost, the dimmed row, the drop line and the outline from the ${theme.id} theme in ${mode} mode`, async () => {
        await renderAsync(theme, mode);
        await dragAsync("Notes", "Trash", 0.9, false);
        const dragged = tree.shownGhost();
        const ghostStyle = getComputedStyle(dragged);
        const lineStyle = getComputedStyle(tree.shownLine());
        const lineLook = [lineStyle.backgroundColor, Number.parseFloat(lineStyle.height)];
        const borderWidth = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nol-border-width"));
        pointer("pointermove", row("Readme"), yAt("Readme", 0.5));
        pointer("pointermove", row("Source"), yAt("Source", 0.5));
        await fixture.whenStable();
        const outline = getComputedStyle(row("Source"));

        expect(getComputedStyle(row("Notes")).opacity).toBe("0.5");
        expect([ghostStyle.backgroundColor, ghostStyle.borderTopColor, ghostStyle.borderTopStyle, ghostStyle.position, ghostStyle.pointerEvents]).toEqual([AppearanceFixture.readColor(theme, mode, "window"),
          AppearanceFixture.readColor(theme, mode, "card-border"), "solid", "fixed", "none"]);
        AppearanceFixture.expectLook(ghostStyle.boxShadow, theme, "shadow-large", "box-shadow");
        AppearanceFixture.expectLook(ghostStyle.borderTopLeftRadius, theme, "radius-small", "border-top-left-radius");
        AppearanceFixture.expectLook(`${dragged.getBoundingClientRect().height}px`, theme, "tree-row-height", "height");
        expect(lineLook).toEqual([AppearanceFixture.readColor(theme, mode, "accent"), 2 * borderWidth]);
        expect([outline.outlineColor, outline.outlineStyle, Number.parseFloat(outline.outlineWidth)]).toEqual([AppearanceFixture.readColor(theme, mode, "accent"), "solid", borderWidth]);
      });
});

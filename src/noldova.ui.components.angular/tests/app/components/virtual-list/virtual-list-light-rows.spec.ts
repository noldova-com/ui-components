/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, signal, viewChild } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { userEvent } from "vitest/browser";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualRowEndDirective } from "../../../../src/app/components/virtual-list/virtual-row-end.directive";
import { VirtualListAlign } from "../../../../src/app/enums/virtual-list-align";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import type { IVirtualRowContext } from "../../../../src/app/interfaces/i-virtual-row-context";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import type { VirtualListChoice } from "../../../../src/app/models/virtual-list-choice";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { VirtualRowLight } from "../../../../src/app/models/virtual-row-light";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { KeyedVirtualListSourceFixture } from "../../../fixtures/keyed-virtual-list-source.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";
import { VirtualListDrawnFixture } from "../../../fixtures/virtual-list-drawn.fixture";

// A feed of rows 50px tall, opened at row 400, 20,000px from its start. A row whose number ends with 5 marks its end, in both forms, and one whose
// number ends with 9 has no light form.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective, VirtualRowEndDirective],
  template: `
    <nol-virtual-list data-testid="list" label="Messages" [kind]="kind()" [source]="source()" [position]="position"
      (activated)="activated.push($event)">
      <ng-template [nolVirtualRow]="source()" [nolVirtualRowLight]="light()" let-item let-index="index" let-labelId="labelId" let-previousEnd="previousEnd">
        <div class="message" [id]="labelId" [nolVirtualRowEnd]="endOf(index)"
          ><button type="button" (click)="click($event, item)" (auxclick)="click($event, item)">Open</button> <span class="text" style="margin-left: 20px">{{ item }} after {{ previousEnd ?? "none" }}</span
          >@if (hasOwnDrags()) {<a href="#books">Books</a><img alt="" [src]="picture"><b draggable="true">Card</b>}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 50px; overflow: hidden; }
    img { width: 30px; height: 15px; }`
})
class LightRowsHostComponent {
  public readonly kind: WritableSignal<VirtualListKind> = signal(VirtualListKind.Feed);
  public readonly position: VirtualListPosition = new VirtualListPosition(400, null, 0);
  public readonly source: WritableSignal<KeyedVirtualListSourceFixture> = signal(LightRowsHostComponent.numbered());
  public readonly light: WritableSignal<((context: IVirtualRowContext<string>) => VirtualRowLight | null) | null> = signal(t => this.drawLight(t));
  public readonly list: Signal<VirtualListComponent<string>> = viewChild.required<VirtualListComponent<string>>(VirtualListComponent);
  public readonly hasOwnDrags: WritableSignal<boolean> = signal(false);
  public readonly picture: string = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='15'/%3E";
  public readonly clicked: string[] = [];
  public readonly keys: string[] = [];
  public readonly activated: VirtualListChoice<string>[] = [];
  public readonly built: string[] = [];

  public static numbered(): KeyedVirtualListSourceFixture {
    const source = new KeyedVirtualListSourceFixture(2_000, 50);
    source.know(0, 2_000);
    return source;
  }

  public click(event: MouseEvent, item: string): void {
    this.clicked.push(item);
    this.keys.push(`${event.type}${event.shiftKey ? " shift" : ""}`);
  }

  public endOf(index: number): string | null {
    return index % 10 === 5 ? "folded" : null;
  }

  private drawLight({ $implicit, index, labelId, previousEnd }: IVirtualRowContext<string>): VirtualRowLight | null {
    if (index % 10 === 9)
      return null;
    this.built.push($implicit);
    const element = document.createElement("div");
    element.className = "light";
    element.id = labelId;
    element.style.height = "50px";
    element.innerHTML = "<button type=\"button\">Open</button> <span class=\"text\" style=\"margin-left: 20px\"></span>"
      + (this.hasOwnDrags() ? `<a href="#books">Books</a><img alt="" src="${this.picture}"><b draggable="true">Card</b>` : String.empty);
    DomFixture.one(element, ".text").textContent = `${$implicit} after ${previousEnd ?? "none"}`;
    return new VirtualRowLight(element, this.endOf(index));
  }
}

class ListJump {
  public readonly name: string;
  public readonly jump: () => void;

  public constructor(name: string, jump: () => void) {
    this.name = name;
    this.jump = jump;
  }
}

describe("VirtualListComponent drawing light rows in a fast scroll", () => {
  let created: ComponentFixture<LightRowsHostComponent>;
  let drawn: VirtualListDrawnFixture;
  let time: TestTimeSource;

  async function settleAsync(): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await created.whenStable();
  }

  async function stepAsync(distance: number, milliseconds: number = 16): Promise<void> {
    time.advance(milliseconds);
    drawn.step(distance);
    await settleAsync();
  }

  // Five steps of 75px a millisecond, after which rows 520 to 526 are in view.
  async function flickAsync(): Promise<void> {
    for (let step = 0; step < 5; step++)
      await stepAsync(1200);
  }

  async function frameAsync(): Promise<void> {
    time.runFrames();
    await settleAsync();
  }

  function pressScrollbar(): void {
    const box = viewport().getBoundingClientRect();
    viewport().dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: box.left + viewport().clientWidth + 1, clientY: box.top + 8, buttons: 1 }));
  }

  function letGo(): void {
    document.dispatchEvent(new PointerEvent("pointerup"));
  }

  async function dragAsync(distance: number, steps: number): Promise<void> {
    for (let step = 0; step < steps; step++) {
      time.advance(16);
      viewport().scrollTop += distance;
      viewport().dispatchEvent(new Event("scroll"));
      await settleAsync();
    }
  }

  function press(key: string): void {
    viewport().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    viewport().dispatchEvent(new Event("scroll"));
  }

  // The wait, and the three frames that show the view in one place.
  function rest(): void {
    time.advance(100);
    watch(3);
  }

  function watch(frames: number): void {
    for (let frame = 0; frame < frames; frame++)
      time.runFrames();
  }

  // Four rows a frame, so 30 frames fill more rows than the list draws.
  async function fillAsync(): Promise<void> {
    for (let frame = 0; frame < 30 && light().length > 0; frame++)
      await frameAsync();
    await settleAsync();
  }

  function viewport(): HTMLElement {
    return DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport");
  }

  function slots(): readonly HTMLElement[] {
    return DomFixture.all(viewport(), "[data-nol-row]");
  }

  function slot(index: number): HTMLElement {
    return DomFixture.one(viewport(), `[data-nol-row="${index}"]`);
  }

  function light(): readonly number[] {
    return slots().filter(t => !Object.isNull(t.querySelector(".light"))).map(t => Number(t.getAttribute("data-nol-row")));
  }

  function inView(): readonly HTMLElement[] {
    const view = viewport().getBoundingClientRect();
    return slots().filter(t => t.getBoundingClientRect().bottom > view.top && t.getBoundingClientRect().top < view.bottom);
  }

  function places(): readonly string[] {
    return inView().map(t => `${t.getAttribute("data-nol-row")} ${t.getBoundingClientRect().top}`);
  }

  function texts(): readonly string[] {
    return slots().map(t => DomFixture.one(t, ".text").textContent);
  }

  function expected(): readonly string[] {
    return slots().map(t => Number(t.getAttribute("data-nol-row"))).map(t => `item ${t} after ${t % 10 === 6 ? "folded" : "none"}`);
  }

  beforeEach(async () => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    created = TestBed.createComponent(LightRowsHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    await settleAsync();
    drawn = new VirtualListDrawnFixture(viewport());
  });

  afterEach(() => DomFixture.selection().removeAllRanges());

  it("draws rows light only once a scroll is fast, keeps the ones drawn before full, and draws every row full when no light form is bound", async () => {
    await stepAsync(150);
    await stepAsync(150);
    await stepAsync(150);
    const slow = light();
    await stepAsync(1200);
    await stepAsync(1200);
    const full = slots().filter(t => Object.isNull(t.querySelector(".light"))).map(t => Number(t.getAttribute("data-nol-row")));
    const fast = light();
    await frameAsync();
    created.componentInstance.light.set(null);
    await stepAsync(1200);
    await stepAsync(1200);

    expect(slow).toEqual([]);
    expect(fast.length).toBeGreaterThan(0);
    expect(fast.filter(t => t % 10 === 9)).toEqual([]);
    expect(full.filter(t => t > Math.min(...fast))).toEqual(full.filter(t => t > Math.min(...fast) && t % 10 === 9));
    expect(light()).toEqual([]);
  });

  it("makes the light rows full once the scroll has rested, four a frame from the view outward, and no row in view moves", async () => {
    await flickAsync();
    const before = places();
    const seen = inView().map(t => Number(t.getAttribute("data-nol-row")));
    const started = light();
    await settleAsync();
    await settleAsync();
    const isSettledLight = created.componentInstance.list().isSettled();
    time.advance(99);
    const waiting = time.frameCount;
    time.advance(1);
    watch(2);
    await settleAsync();
    const watched = light();
    watch(1);
    await frameAsync();
    const first = started.filter(t => !light().includes(t));
    await frameAsync();
    const second = started.filter(t => !light().includes(t));
    const moved = places();
    await fillAsync();

    expect([waiting, watched, first.length, second.length]).toEqual([0, started, 4, 8]);
    expect(first.every(t => seen.includes(t))).toBe(true);
    expect(seen.filter(t => started.includes(t) && !second.includes(t))).toEqual([]);
    expect([moved, places()]).toEqual([before, before]);
    expect([isSettledLight, created.componentInstance.list().isSettled(), time.frameCount]).toEqual([false, true, 0]);
  });

  it("goes on drawing light rows in a fast scroll whose every frame takes longer than the wait for a rest", async () => {
    await flickAsync();
    const full: (readonly number[])[] = [];
    for (let step = 0; step < 3; step++) {
      time.advance(250);
      await frameAsync();
      drawn.step(3500);
      await settleAsync();
      full.push(inView().filter(t => Object.isNull(t.querySelector(".light"))).map(t => Number(t.getAttribute("data-nol-row"))).filter(t => t % 10 !== 9));
    }

    expect(full).toEqual([[], [], []]);
  });

  it("makes the light rows full while the scroll goes on slowly, and draws light again when it is fast before that frame", async () => {
    await flickAsync();
    await stepAsync(-20);
    await stepAsync(-20);
    const paceless = time.frameCount;
    await stepAsync(-20);
    const slowing = time.frameCount;
    const count = light().length;
    for (let step = 0; step < 4; step++)
      await stepAsync(-1200);
    const again = light().length;
    await frameAsync();

    expect([paceless, slowing, light().length]).toEqual([0, 1, again]);
    expect(count).toBeGreaterThan(0);
  });

  it("draws the rows of a fast drag of the scrollbar's thumb light, and full once the thumb rested, while it is still held", async () => {
    pressScrollbar();
    await dragAsync(1200, 4);
    const dragged = inView().filter(t => !Object.isNull(t.querySelector(".light"))).length;
    rest();
    await fillAsync();
    const rested = light();
    letGo();

    expect(dragged).toBeGreaterThan(0);
    expect(rested).toEqual([]);
  });

  it("draws light from the first fast step after the thumb rested, while it is still held", async () => {
    pressScrollbar();
    await dragAsync(1200, 1);
    const first = light();
    await dragAsync(1200, 3);
    rest();
    await fillAsync();
    const rested = light();
    await dragAsync(5000, 1);
    const again = light().length;
    letGo();

    expect([first, rested]).toEqual([[], []]);
    expect(again).toBeGreaterThan(0);
  });

  it.each([
    new ListJump("the End key", () => press("End")),
    new ListJump("the Home key", () => press("Home")),
    new ListJump("Page Down", () => press("PageDown")),
    new ListJump("a press on the scrollbar's track", () => {
      pressScrollbar();
      viewport().scrollTop += 5000;
      viewport().dispatchEvent(new Event("scroll"));
      letGo();
    }),
    new ListJump("a jump to the last row", () => created.componentInstance.list().reveal(1_999, VirtualListAlign.End)),
    new ListJump("a jump to a row", () => created.componentInstance.list().reveal(1_200, VirtualListAlign.Center)),
    new ListJump("one hard turn of a mouse wheel", () => {
      drawn.step(5000);
    })
  ])("draws no row light for $name, also after a fast drag of the scrollbar", async ({ jump }) => {
    pressScrollbar();
    await dragAsync(1200, 4);
    const dragged = light().length;
    letGo();
    rest();
    await fillAsync();
    const before = places();
    time.advance(200);
    jump();
    const atOnce = light();
    await settleAsync();

    expect(dragged).toBeGreaterThan(0);
    expect(places()).not.toEqual(before);
    expect([atOnce, light()]).toEqual([[], []]);
  });

  it("waits again when the rest ends after the view moved and before the list hears of it", async () => {
    await flickAsync();
    time.advance(99);
    drawn.step(1200, () => time.advance(1));
    await settleAsync();
    const moved = time.frameCount;
    time.advance(99);
    const waiting = time.frameCount;
    time.advance(1);

    expect([moved, waiting, time.frameCount]).toEqual([0, 0, 1]);
  });

  it("gives the row after a light one its end, in the light form built once, while they become full, and after", async () => {
    await flickAsync();
    const started = [texts(), expected()];
    const { built } = created.componentInstance;
    rest();
    await frameAsync();
    const between = [texts(), expected()];
    await fillAsync();

    expect(started[0]).toEqual(started[1]);
    expect([built.length > 0, new Set(built).size]).toEqual([true, built.length]);
    expect(between[0]).toEqual(between[1]);
    expect(texts()).toEqual(expected());
  });

  it("makes the light rows in view full on a press, and a real click on a light row's button clicks the full row's once", async () => {
    await flickAsync();
    const at = DomFixture.present(inView().find(t => t.getBoundingClientRect().top >= viewport().getBoundingClientRect().top && !Object.isNull(t.querySelector(".light"))));
    const row = at.getAttribute("data-nol-row");
    await userEvent.click(DomFixture.one(at, "button"), { force: true });
    await settleAsync();

    expect(created.componentInstance.clicked).toEqual([`item ${row}`]);
    expect(inView().filter(t => !Object.isNull(t.querySelector(".light")))).toEqual([]);
  });

  it("clicks a full row's button once, and nothing where a press on a light row meets no control", async () => {
    await flickAsync();
    const button = DomFixture.present(inView().find(t => !Object.isNull(t.querySelector(".light"))));
    await userEvent.click(DomFixture.one(button, ".text"), { force: true });
    await settleAsync();
    const none = [...created.componentInstance.clicked];
    await userEvent.click(DomFixture.one(button, "button"), { force: true });
    await settleAsync();

    expect([none, created.componentInstance.clicked]).toEqual([[], [`item ${button.getAttribute("data-nol-row")}`]]);
  });

  it("chooses a light row of an options list with a real click on its text, once", async () => {
    created.componentInstance.kind.set(VirtualListKind.Options);
    await settleAsync();
    await flickAsync();
    const row = DomFixture.present(inView().find(t => t.getBoundingClientRect().top >= viewport().getBoundingClientRect().top && !Object.isNull(t.querySelector(".light"))));
    await userEvent.click(DomFixture.one(row, ".text"), { force: true });
    await settleAsync();

    expect(created.componentInstance.activated.map(t => t.index)).toEqual([Number(row.getAttribute("data-nol-row"))]);
  });

  it("gives a light row's button a real click with Shift and one with the middle button once each, as a full row gets them", async () => {
    await flickAsync();
    const first = DomFixture.present(inView().find(t => t.getBoundingClientRect().top >= viewport().getBoundingClientRect().top && !Object.isNull(t.querySelector(".light"))));
    await userEvent.click(DomFixture.one(first, "button"), { force: true, modifiers: ["Shift"] });
    await settleAsync();
    await flickAsync();
    const second = DomFixture.present(inView().find(t => t.getBoundingClientRect().top >= viewport().getBoundingClientRect().top && !Object.isNull(t.querySelector(".light"))));
    await userEvent.click(DomFixture.one(second, "button"), { force: true, button: "middle" });
    await settleAsync();

    expect(created.componentInstance.keys).toEqual(["click shift", "auxclick"]);
    expect(created.componentInstance.clicked).toEqual([first, second].map(t => `item ${t.getAttribute("data-nol-row")}`));
  });

  // From the third row in view, as the browser scrolls a view whose text is selected near its edge. The browser takes selected text for something to
  // drag once the pointer moves again, on macOS only when the press was held before, so the page holds the mouse's press for as long as a person may.
  it.each([
    ["over at once", 2, 2, 1, 0], ["over after a hold", 2, 2, 12, 200], ["down to another row", 2, 4, 12, 200], ["up to another row", 4, 2, 12, 200]
  ])("selects the text a press on a light row is dragged %s", async (_, from, to, steps, held) => {
    await flickAsync();
    document.addEventListener("mousedown", () => {
      for (const end = performance.now() + held; performance.now() < end;);
    }, { once: true });
    const rows = inView().filter(t => t.getBoundingClientRect().top >= viewport().getBoundingClientRect().top);
    const pressed = rows.map(t => !Object.isNull(t.querySelector(".light")));
    const list = DomFixture.one(DomFixture.host(created), "nol-virtual-list");
    const area = list.getBoundingClientRect();
    const [first, last] = [from, to].toSorted((a, b) => a - b).map(t => DomFixture.one(DomFixture.at(rows, t), ".text").getBoundingClientRect());
    const start = { x: DomFixture.present(first).left - area.left - 10, y: DomFixture.present(first).top - area.top + DomFixture.present(first).height / 2 };
    const end = { x: DomFixture.present(last).right - area.left - 1, y: DomFixture.present(last).top - area.top + DomFixture.present(last).height / 2 };
    await userEvent.dragAndDrop(list, list, { force: true, steps, sourcePosition: from > to ? end : start, targetPosition: from > to ? start : end });
    await settleAsync();
    const texts = rows.slice(Math.min(from, to), Math.max(from, to) + 1).map(t => DomFixture.one(t, ".text").textContent);

    expect(pressed[from]).toBe(true);
    expect(DomFixture.selection().toString().replace(/\s+/g, "")).toBe(texts.join("Open").replace(/\s+/g, ""));
    expect([light(), created.componentInstance.clicked]).toEqual([[], []]);
  });

  it.each(["a", "img", "b"])("leaves the drag of a light row's own <%s> to the browser", async tag => {
    created.componentInstance.hasOwnDrags.set(true);
    await flickAsync();
    const row = DomFixture.at(inView().filter(t => t.getBoundingClientRect().top >= viewport().getBoundingClientRect().top), 2);
    const isLight = !Object.isNull(row.querySelector(".light"));
    const list = DomFixture.one(DomFixture.host(created), "nol-virtual-list");
    const area = list.getBoundingClientRect();
    const { left, top, height } = DomFixture.one(row, tag).getBoundingClientRect();
    const start = { x: left - area.left + 8, y: top - area.top + height / 2 };
    const drags: DragEvent[] = [];
    const listening = new AbortController();
    document.addEventListener("dragstart", t => drags.push(t), { signal: listening.signal });
    await userEvent.dragAndDrop(list, list, { force: true, steps: 12, sourcePosition: start, targetPosition: { x: start.x, y: start.y + 60 } });
    listening.abort();
    await settleAsync();

    expect(isLight).toBe(true);
    expect(drags.map(t => t.target)).toEqual([DomFixture.one(row, tag)]);
    expect(drags.map(t => t.defaultPrevented)).toEqual([false]);
    expect([DomFixture.selection().toString(), created.componentInstance.clicked]).toEqual(["", []]);
  });

  it.each([
    ["released", (): boolean => document.dispatchEvent(new PointerEvent("pointerup", { clientX: 200, clientY: 100 }))],
    ["released outside the window", (): boolean => document.dispatchEvent(new PointerEvent("pointerup", { clientX: -50, clientY: -50 }))],
    ["cancelled", (): boolean => document.dispatchEvent(new PointerEvent("pointercancel"))],
    ["left with the window", (): boolean => window.dispatchEvent(new Event("blur"))]
  ])("lets selected text be dragged again once a press on a light row is %s", async (_, end) => {
    await flickAsync();
    const row = DomFixture.present(inView().find(t => !Object.isNull(t.querySelector(".light"))));
    const { left, top } = DomFixture.one(row, ".text").getBoundingClientRect();
    DomFixture.one(row, ".text").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse", clientX: left, clientY: top + 5 }));
    const isStopped = (): boolean => !DomFixture.one(row, ".message").dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true }));
    const during = isStopped();
    end();

    expect([during, isStopped()]).toEqual([true, false]);
  });

  it("makes every light row full when a selection reaches into the list, and draws none while it lasts", async () => {
    await flickAsync();
    const text = DomFixture.firstTextOf(DomFixture.one(DomFixture.at(inView(), 0), ".text"));
    DomFixture.selection().setBaseAndExtent(text, 0, text, 4);
    await settleAsync();
    const selected = light();
    await stepAsync(1200);
    await stepAsync(1200);
    const during = light();
    DomFixture.selection().removeAllRanges();
    await settleAsync();
    await stepAsync(1200);
    await stepAsync(1200);

    expect([selected, during]).toEqual([[], []]);
    expect(light().length).toBeGreaterThan(0);
  });

  it("makes an updated light row full at once, keeps a swapped one light, and shows the swapped item once the row is full", async () => {
    await flickAsync();
    const [updated, swapped] = [DomFixture.at(light(), 0), DomFixture.at(light(), 1)];
    const source = created.componentInstance.source();
    source.known.set(updated, `item ${updated} new`);
    source.reportUpdated(updated, 1);
    source.reportSwapped(swapped, `item ${swapped} short`);
    await settleAsync();
    const now = [light().includes(updated), light().includes(swapped), DomFixture.one(slot(updated), ".text").textContent?.startsWith(`item ${updated} new `)];
    rest();
    await fillAsync();

    expect(now).toEqual([false, true, true]);
    expect(DomFixture.one(slot(swapped), ".text").textContent).toContain(`item ${swapped} short `);
  });

  it("keeps the controls of a light row from the Tab key until it is full", async () => {
    await flickAsync();
    const index = DomFixture.at(light(), 0);
    const before = DomFixture.one(slot(index), "button").tabIndex;
    rest();
    await fillAsync();

    expect([before, DomFixture.one(slot(index), "button").tabIndex]).toEqual([-1, 0]);
  });

  it("builds a light row again when its place changes, and only then", async () => {
    await flickAsync();
    const index = DomFixture.at(light().filter(t => t % 10 === 1), 0);
    const before = DomFixture.one(slot(index), ".light");
    await stepAsync(10);
    const kept = DomFixture.one(slot(index), ".light");
    const source = created.componentInstance.source();
    for (let at = 2_000; at > 0; at--)
      source.known.set(at, `item ${at - 1}`);
    source.known.set(0, "new 0");
    source.reportInserted(0, 1);
    await settleAsync();
    const after = DomFixture.one(slot(index + 1), ".light");

    expect([kept === before, after === before, DomFixture.one(after, ".text").textContent?.startsWith(`item ${index} `), slots().every(t => t.querySelectorAll(".message, .light").length === 1)])
      .toEqual([true, false, true, true]);
  });

  it("makes light rows full in the next frame once a row is revealed, and the row that takes the focus is full at once", async () => {
    await flickAsync();
    const index = DomFixture.at(light(), 0);
    created.componentInstance.list().focusRow(index);
    await settleAsync();
    const focused = light().includes(index);
    created.componentInstance.list().reveal(index, VirtualListAlign.Start);
    await settleAsync();

    expect([focused, time.frameCount]).toEqual([false, 1]);
  });

  it("draws every row of a new source full, and leaves nothing waiting when it is destroyed while rows are light", async () => {
    await flickAsync();
    created.componentInstance.source.set(LightRowsHostComponent.numbered());
    await settleAsync();
    const renewed = [light(), time.frameCount];
    await flickAsync();
    const before = light().length;
    time.advance(100);
    created.destroy();

    expect(renewed).toEqual([[], 0]);
    expect(before).toBeGreaterThan(0);
    expect([time.timerCount, time.frameCount]).toEqual([0, 0]);
  });
});

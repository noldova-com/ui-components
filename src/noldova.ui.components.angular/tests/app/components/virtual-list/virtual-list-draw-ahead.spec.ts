/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { VirtualListKind } from "../../../../src/app/enums/virtual-list-kind";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { VirtualListPosition } from "../../../../src/app/models/virtual-list-position";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { RenderedFrameFixture } from "../../../fixtures/rendered-frame.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";
import { VirtualListDrawnFixture } from "../../../fixtures/virtual-list-drawn.fixture";

// A feed of rows 50px tall, opened at row 400, 20,000px from its start.
@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Messages" [kind]="kind" [source]="source" [position]="position">
      <ng-template [nolVirtualRow]="source" let-item>
        <div class="message">{{ item }}</div>
      </ng-template>
    </nol-virtual-list>
  `,
  styles: `nol-virtual-list { width: 400px; height: 300px; --nol-virtual-list-slot-gap: 0px; }
    .message { box-sizing: border-box; height: 50px; overflow: hidden; }`
})
class DrawAheadHostComponent {
  public readonly kind: VirtualListKind = VirtualListKind.Feed;
  public readonly position: VirtualListPosition = new VirtualListPosition(400, null, 0);
  public readonly source: ArrayVirtualListSource<string> = new ArrayVirtualListSource(Array.from({ length: 2_000 }, (_, t) => `m${t}`), t => t, 50);
}

describe("VirtualListComponent drawing ahead of a fast scroll", () => {
  let created: ComponentFixture<DrawAheadHostComponent>;
  let drawn: VirtualListDrawnFixture;
  let time: TestTimeSource;

  async function settleAsync(): Promise<void> {
    await RenderedFrameFixture.nextAsync();
    await created.whenStable();
  }

  async function stepAsync(distance: number): Promise<string> {
    const empty = drawn.step(distance);
    await settleAsync();
    return `${empty} ${drawn.rows()}`;
  }

  function runFrames(count: number): void {
    for (let frame = 0; frame < count; frame++)
      time.runFrames();
  }

  // One frame that takes longer than the wait for a rest, and shows the view where it was.
  async function slowFrameAsync(): Promise<void> {
    time.advance(250);
    runFrames(1);
    await settleAsync();
  }

  beforeEach(async () => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [{ provide: ClockTokens.timeSource, useValue: time }] });
    created = TestBed.createComponent(DrawAheadHostComponent);
    created.autoDetectChanges();
    await created.whenStable();
    await settleAsync();
    drawn = new VirtualListDrawnFixture(DomFixture.one(DomFixture.host(created), ".nol-virtual-list-viewport"));
  });

  it("draws as far ahead as the next step of a fast scroll reaches, so after the first step no frame shows empty space, down and back up", async () => {
    const opened = drawn.rows();
    const down = [await stepAsync(1200), await stepAsync(1200), await stepAsync(1200)];
    const up = [await stepAsync(-1200), await stepAsync(-1200), await stepAsync(-1200)];

    expect([opened, down, up]).toEqual(["388-418", ["300 412-458", "0 436-482", "0 460-506"], ["300 419-466", "0 395-442", "0 371-418"]]);
  });

  it("draws no more than the rows within 600px of the view while a scroll is no faster than 500px a step, and after a jump further than 3,000px", async () => {
    const steady = [await stepAsync(500), await stepAsync(500), await stepAsync(-500)];
    await stepAsync(1200);
    time.advance(200);
    runFrames(3);
    const jumped = await stepAsync(4000);

    expect([steady, jumped]).toEqual([["0 398-428", "0 408-438", "0 398-428"], "300 502-532"]);
  });

  it("draws 3,600px ahead in a scroll whose steps are longer than 3,000px, so only its first step shows empty space", async () => {
    const first = await stepAsync(3500);
    time.advance(16);
    const second = await stepAsync(3500);
    time.advance(16);
    const third = await stepAsync(3500);

    expect([first, second, third]).toEqual(["300 458-488", "300 528-618", "0 598-688"]);
  });

  it("keeps the rows drawn ahead as a scroll slows until the view nears them, and lets them go once the scroll has rested", async () => {
    await stepAsync(1200);
    const slowed = [await stepAsync(100), await stepAsync(100)];
    time.advance(199);
    await settleAsync();
    const waiting = [drawn.rows(), time.frameCount];
    time.advance(1);
    runFrames(2);
    await settleAsync();
    const watched = [drawn.rows(), time.frameCount];
    runFrames(1);
    await settleAsync();

    expect([slowed, waiting, watched]).toEqual([["0 414-458", "0 416-458"], ["416-458", 0], ["416-458", 1]]);
    expect([drawn.rows(), time.timerCount, time.frameCount]).toEqual(["416-446", 0, 0]);
  });

  it("keeps drawing ahead in a scroll whose every frame takes longer than 200 ms, so only its first step shows empty space", async () => {
    const steps = [await stepAsync(1200)];
    for (let step = 0; step < 3; step++) {
      await slowFrameAsync();
      steps.push(await stepAsync(1200));
    }

    expect(steps).toEqual(["300 412-458", "0 436-482", "0 460-506", "0 484-530"]);
  });

  it("takes steps longer than 3,000px in frames slower than 200 ms as one scroll, not as jumps", async () => {
    const steps = [await stepAsync(3500)];
    for (let step = 0; step < 2; step++) {
      await slowFrameAsync();
      steps.push(await stepAsync(3500));
    }

    expect(steps).toEqual(["300 458-488", "300 528-618", "0 598-688"]);
  });

  it("goes on drawing ahead when a longer scroll starts before the rows drawn ahead were let go", async () => {
    await stepAsync(1200);
    time.advance(150);
    const hold = (event: Event): void => event.stopImmediatePropagation();
    document.addEventListener("scrollend", hold, { capture: true });
    try {
      const next = await stepAsync(1200);
      time.advance(200);
      runFrames(3);
      await settleAsync();

      expect([next, drawn.rows()]).toEqual(["0 436-482", "436-482"]);
    } finally {
      document.removeEventListener("scrollend", hold, { capture: true });
    }
  });

  it("keeps the rows drawn ahead when their 200 ms end after the view moved again and before the list hears of it", async () => {
    await stepAsync(1200);
    time.advance(199);
    const empty = drawn.step(1200, () => {
      time.advance(1);
      TestBed.tick();
    });
    await settleAsync();

    expect([empty, drawn.rows()]).toEqual([0, "436-482"]);
  });

  it("waits again when the view moved in a frame it watches, before the list hears of it", async () => {
    await stepAsync(1200);
    time.advance(200);
    runFrames(2);
    const empty = drawn.step(1200, () => {
      runFrames(1);
      TestBed.tick();
    });
    await settleAsync();

    expect([empty, drawn.rows(), time.timerCount, time.frameCount]).toEqual([0, "436-482", 1, 0]);
  });

  it("leaves nothing waiting when it is taken out of the document before the rows drawn ahead were let go", async () => {
    await stepAsync(1200);
    const waiting = time.timerCount;
    DomFixture.host(created).remove();
    await settleAsync();
    time.advance(200);
    runFrames(3);
    await settleAsync();

    expect([waiting, time.timerCount, time.frameCount]).toEqual([1, 0, 0]);
  });

  it("leaves nothing waiting when it is destroyed while rows are drawn ahead", async () => {
    await stepAsync(1200);
    time.advance(200);
    const watching = time.frameCount;
    created.destroy();

    expect([watching, time.timerCount, time.frameCount]).toEqual([1, 0, 0]);
  });
});

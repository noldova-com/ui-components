/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { TestBed } from "@angular/core/testing";

import { GalleryMotionComponent } from "../../../src/app/components/gallery/gallery-motion.component";
import { SpinnerComponent } from "../../../src/app/components/spinner/spinner.component";
import { AppearanceService } from "../../../src/app/services/appearance.service";
import { MotionBeatService } from "../../../src/app/services/motion-beat.service";
import { AppearanceFixture } from "../../../src/testing/services/appearance-fixture";
import { DomFixture } from "../../fixtures/dom.fixture";
import { MotionFixture } from "../../fixtures/motion.fixture";
import { TabLeadingFixture } from "../../fixtures/tab-leading.fixture";

class StartedAnimation {
  public readonly animation: CSSAnimation;
  public readonly now: number;
  public readonly ownStart: number;
  public readonly start: number;

  public constructor(animation: CSSAnimation, now: number, ownStart: number, start: number) {
    this.animation = animation;
    this.now = now;
    this.ownStart = ownStart;
    this.start = start;
  }
}

describe("MotionBeatService", () => {
  const tick = 50;
  let sheet: HTMLStyleElement;
  let area: HTMLElement;

  beforeEach(() => {
    AppearanceFixture.apply();
    sheet = document.head.appendChild(document.createElement("style"));
    sheet.textContent = "@keyframes zz-turn { to { transform: rotate(360deg); } } .zz-before::before { content: \"\"; animation: var(--nol-motion-pulse); }";
    area = document.body.appendChild(document.createElement("div"));
  });

  afterEach(async () => {
    area.remove();
    sheet.remove();
    AppearanceFixture.reset();
    await MotionFixture.resetAsync();
  });

  const add = (parent: HTMLElement = area): HTMLElement => parent.appendChild(document.createElement("div"));

  const animationOf = (element: HTMLElement, name: string): CSSAnimation =>
    DomFixture.present(element.getAnimations({ subtree: true }).find((t): t is CSSAnimation => t instanceof CSSAnimation && t.animationName === name));

  const startOf = (animation: CSSAnimation): number => Number(Number(animation.startTime).toFixed(3));

  const offTick = (start: number): number => Math.abs(start % tick);

  const startedAsync = (element: HTMLElement, begin: () => void): Promise<StartedAnimation> => new Promise(resolve => {
    let ownStart = Number.NaN;
    const first = (event: AnimationEvent): void => {
      if (event.target === element)
        ownStart = startOf(animationOf(element, event.animationName));
    };
    window.addEventListener("animationstart", first, { capture: true });
    element.addEventListener("animationstart", event => {
      window.removeEventListener("animationstart", first, { capture: true });
      const animation = animationOf(element, event.animationName);
      resolve(new StartedAnimation(animation, Number(document.timeline.currentTime), ownStart, startOf(animation)));
    }, { once: true });
    begin();
  });

  const animateAsync = (animation: string): Promise<StartedAnimation> => {
    const element = add();
    return startedAsync(element, () => element.style.animation = animation);
  };

  const redrawsOf = (element: HTMLElement): readonly number[] => {
    const animation = DomFixture.present(element.getAnimations({ subtree: true }).find(t => t instanceof CSSAnimation));
    const effect = animation.effect as KeyframeEffect;
    const look = getComputedStyle(DomFixture.present(effect.target), effect.pseudoElement);
    const step = tick / 10;
    const redraws: number[] = [];
    let before = "";
    animation.pause();
    for (let time = 0; time < 2 * Number(effect.getTiming().duration); time += step) {
      animation.currentTime = time + step / 2;
      const shown = `${look.opacity} ${look.transform}`;
      if (time > 0 && shown !== before)
        redraws.push(time);
      before = shown;
    }
    return redraws;
  };

  const ticks = (count: number): readonly number[] => Array.from({ length: count }, (_, t) => (t + 1) * tick);

  it("draws a working tab's dot, any dot with the pulse and the spinner anew 20 times a second, on the ticks, never on each of the screen's frames", () => {
    const tab = TabLeadingFixture.render(t => {
      t.leadingSpinner.set(true);
      t.workDot.set(true);
      t.working.set(true);
    });
    const tabDot = redrawsOf(tab.part(".nol-tab-leading.nol-tab-work-dot"));
    const motion = TestBed.createComponent(GalleryMotionComponent);
    motion.detectChanges();
    const host = DomFixture.host(motion);

    expect(tabDot).toEqual(ticks(63));
    expect(redrawsOf(DomFixture.one(host, ".nol-gallery-motion-dot"))).toEqual(ticks(63));
    expect(redrawsOf(DomFixture.one(host, ".nol-spinner-ring"))).toEqual(ticks(31));
  });

  it("starts an endless animation that moves in steps on the tick that runs as it begins", async () => {
    TestBed.inject(MotionBeatService);
    const turn = await animateAsync("zz-turn 1s steps(20, end) infinite");

    expect(turn.start).toBe(Math.floor(turn.now / tick) * tick);
  });

  it("starts each pulse on a tick of its own, seven after the one before, on an element or its pseudo-element, so dots that appear together don't fade together", async () => {
    TestBed.inject(MotionBeatService);
    const plain = [add(), add()];
    const dotted = add();
    const pulses = await Promise.all([
      ...plain.map(t => startedAsync(t, () => t.style.animation = "var(--nol-motion-pulse)")),
      startedAsync(dotted, () => dotted.classList.add("zz-before"))
    ]);
    const starts = pulses.map(t => t.start).sort((t, u) => u - t);

    expect(starts.map(offTick)).toEqual([0, 0, 0]);
    expect(starts.map(t => (DomFixture.at(starts, 0) - t) / tick)).toEqual([0, 7, 14]);
  });

  it("gives 32 pulses 32 different ticks, and the next one the first's again", async () => {
    TestBed.inject(MotionBeatService);
    const pulses = await Promise.all(Array.from({ length: 33 }, () => animateAsync("var(--nol-motion-pulse)")));
    const starts = pulses.map(t => t.start / tick % 32);

    expect(new Set(starts).size).toBe(32);
    expect(starts[32]).toBe(starts[0]);
  });

  it("changes the pulse on every tick and never between two, and the spinner on ticks alone", async () => {
    TestBed.inject(MotionBeatService);
    const pulse = await animateAsync("var(--nol-motion-pulse)");
    const effect = pulse.animation.effect as KeyframeEffect;
    const offsets = effect.getKeyframes().map(t => t.computedOffset * Number(effect.getTiming().duration) / tick);
    const spinner = TestBed.createComponent(SpinnerComponent);
    const ring = DomFixture.one(DomFixture.host(spinner), ".nol-spinner-ring");
    const turn = await new Promise<CSSAnimation>(resolve => {
      ring.addEventListener("animationstart", event => resolve(animationOf(ring, event.animationName)), { once: true });
      spinner.detectChanges();
    });
    const turning = turn.effect as KeyframeEffect;

    expect(offsets.map(t => Number(t.toFixed(6)))).toEqual(Array.from({ length: 33 }, (_, t) => t));
    expect([turning.getTiming().duration, turning.getKeyframes()[0]?.easing, offTick(startOf(turn))]).toEqual([16 * tick, "steps(16)", 0]);
  });

  for (const [name, animation] of [["a smooth endless one", "zz-turn 1s linear infinite"], ["one that ends", "zz-turn 1s steps(20, end) 3"]])
    it(`leaves ${name} where it began`, async () => {
      TestBed.inject(MotionBeatService);
      const started = await animateAsync(String(animation));

      expect(started.start).toBe(started.ownStart);
    });

  it("leaves a paused animation paused", async () => {
    TestBed.inject(MotionBeatService);
    const started = await animateAsync("zz-turn 1s steps(20, end) infinite paused");

    expect(started.animation.playState).toBe("paused");
  });

  it("moves an animation once, also when an event names it again, and none for an event without an element", async () => {
    TestBed.inject(MotionBeatService);
    const dot = add();
    const pulse = await startedAsync(dot, () => dot.style.animation = "var(--nol-motion-pulse)");
    dot.dispatchEvent(new AnimationEvent("animationstart", { animationName: "nol-motion-pulse" }));
    document.dispatchEvent(new AnimationEvent("animationstart", { animationName: "nol-motion-pulse" }));

    expect(startOf(animationOf(dot, "nol-motion-pulse"))).toBe(pulse.start);
  });

  it("starts with the appearance, and stops with the app, after which dots that appear together start together", async () => {
    TestBed.inject(AppearanceService);
    const apart = await Promise.all([animateAsync("var(--nol-motion-pulse)"), animateAsync("var(--nol-motion-pulse)")]);
    TestBed.resetTestingModule();
    const together = await Promise.all([animateAsync("var(--nol-motion-pulse)"), animateAsync("var(--nol-motion-pulse)")]);

    expect([apart, together].map(t => new Set(t.map(u => u.start)).size)).toEqual([2, 1]);
  });

  it("has no pulse to start when reduced motion is preferred", async () => {
    const dot = add();
    dot.style.animation = "var(--nol-motion-pulse)";
    const before = getComputedStyle(dot).animationName;
    await MotionFixture.reduceAsync();

    expect([before, getComputedStyle(dot).animationName]).toEqual(["nol-motion-pulse", "none"]);
  });
});

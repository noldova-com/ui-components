/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { userEvent } from "vitest/browser";

import "@noldova/context.core";

import { ChangeSignalFixture } from "./change-signal.fixture";
import { FrameCountFixture } from "./frame-count.fixture";
import { HangLimitFixture } from "./hang-limit.fixture";
import { RenderedFrameFixture } from "./rendered-frame.fixture";

// Presses a key the browser itself scrolls an area with, and waits for the end of that scroll. Every spec that scrolls an area with a key uses it.
// Chromium runs a key's smooth scroll beside the page, on its compositor, on a clock that starts at the key press. When the page's next frame comes later
// than the whole scroll takes, about 150 to 200 ms, the compositor can get the scroll, find its time over and end it without having moved the area: the key
// is lost, with no scroll event, and no wait before the key prevents it (#885, whose comment has a page that shows it).
// So the area scrolls on the page's own thread for the key, where a late frame still puts it at the scroll's end. Chromium scrolls an area there when each
// scroll must paint its background anew, as with one image that scrolls with the content over one that stays; both are transparent here. Nothing else about
// the key changes, so an area that doesn't have the focus, prevents the key or has nothing to scroll still fails.
export class KeyScrollFixture {
  private static readonly images: string = "linear-gradient(transparent, transparent), linear-gradient(transparent, transparent)";
  private static readonly attachments: string = "local, scroll";
  private static readonly shownReads: number = 12;
  private static readonly shownFirst: number = 8;

  private readonly area: HTMLElement;
  private readonly key: string;
  private readonly before: number;
  private readonly started: number = performance.now();
  private readonly frames: FrameCountFixture = new FrameCountFixture();
  private readonly events: ChangeSignalFixture = new ChangeSignalFixture();
  private readonly seen: number[] = [];
  private readonly trace: string[] = [];
  private longest: number = 0;
  private isOver: boolean = false;

  private constructor(area: HTMLElement, key: string) {
    this.area = area;
    this.key = key;
    this.before = area.scrollTop;
  }

  // Gives how far the key moved the area. A key that doesn't move it fails at the limit, with where the key went.
  public static async pressAsync(area: HTMLElement, key: string, limit: number = HangLimitFixture.wait.timeout): Promise<number> {
    return await new KeyScrollFixture(area, key).runAsync(limit);
  }

  private async runAsync(limit: number): Promise<number> {
    const { backgroundImage, backgroundAttachment } = this.area.style;
    const listeners = new AbortController();
    this.listen(listeners.signal);
    this.area.style.backgroundImage = KeyScrollFixture.images;
    this.area.style.backgroundAttachment = KeyScrollFixture.attachments;
    this.frames.start();
    try {
      // A person can't press a key on an area before the page has drawn it, and the browser scrolls with a key only once the area is in a drawn frame, so
      // the key waits for the next one, with every listener already on, so an earlier scroll's end still counts (#451).
      await RenderedFrameFixture.nextAsync();
      void this.timeFramesAsync();
      await userEvent.keyboard(this.key);
      // A scroll done in one late frame sends its scroll end before its scroll event, so the wait takes both, and the area's own handlers have run by then.
      await ChangeSignalFixture.untilAsync(() => expect([this.isOver, this.seen.at(-1)]).toEqual([true, this.area.scrollTop]), recheck => this.events.listen(recheck), limit);
      return this.area.scrollTop - this.before;
    }
    catch (error) {
      throw new Error(this.failure(), { cause: error });
    }
    finally {
      listeners.abort();
      this.frames.stop();
      this.area.style.backgroundImage = backgroundImage;
      this.area.style.backgroundAttachment = backgroundAttachment;
    }
  }

  private listen(signal: AbortSignal): void {
    window.addEventListener("keydown", event => this.trace.push(`keydown ${event.key} reached ${KeyScrollFixture.nameOf(event.target)} at ${this.at()}`), { capture: true, signal });
    this.area.addEventListener("keydown", event => this.trace.push(`the area's handlers left it ${KeyScrollFixture.fateOf(event)} at ${this.at()}`), { signal });
    window.addEventListener("keydown", event => this.trace.push(`it left the window ${KeyScrollFixture.fateOf(event)} at ${this.at()}`), { signal });
    document.addEventListener("scroll", event => this.traceElsewhere(event), { capture: true, signal });
    this.area.addEventListener("scroll", () => this.see(), { signal });
    this.area.addEventListener("scrollend", () => this.end(), { signal });
  }

  private traceElsewhere(event: Event): void {
    if (event.target !== this.area)
      this.trace.push(`${KeyScrollFixture.nameOf(event.target)} scrolled at ${this.at()}`);
  }

  private see(): void {
    this.seen.push(this.area.scrollTop);
    this.events.fire();
  }

  private end(): void {
    if (Math.abs(this.area.scrollTop - this.before) < 1)
      return;
    this.isOver = true;
    this.events.fire();
  }

  // Keeps the longest time between two drawn frames from the key on, until the count stops.
  private async timeFramesAsync(): Promise<void> {
    for (let last = performance.now(); ;) {
      await this.frames.nextAsync();
      const now = performance.now();
      this.longest = Math.max(this.longest, now - last);
      last = now;
    }
  }

  private failure(): string {
    const read = this.seen.length > KeyScrollFixture.shownReads
      ? `${KeyScrollFixture.pixels(this.seen.slice(0, KeyScrollFixture.shownFirst))} … ${KeyScrollFixture.pixels(this.seen.slice(KeyScrollFixture.shownFirst - KeyScrollFixture.shownReads))}`
      : KeyScrollFixture.pixels(this.seen);
    const focused = document.activeElement;
    return `${this.key} didn't scroll ${KeyScrollFixture.nameOf(this.area)} from ${KeyScrollFixture.pixels([this.before])} to a scroll end: `
      + `it is at ${KeyScrollFixture.pixels([this.area.scrollTop])} after ${this.seen.length} scroll events${this.seen.length === 0 ? String.empty : `, ${read}`}, `
      + `and scrolls ${this.area.scrollHeight} over ${this.area.clientHeight}; the page ${document.hasFocus() ? "has" : "doesn't have"} the focus, `
      + `on ${focused === this.area ? "the area" : KeyScrollFixture.nameOf(focused)}, ${document.hidden ? "hidden" : "shown"}, `
      + `and drew ${this.frames.frames} frames, the longest ${Math.round(this.longest)} ms. The key: ${this.trace.length === 0 ? "no keydown reached the window" : this.trace.join(", ")}.`;
  }

  private at(): string {
    return `${Math.round(performance.now() - this.started)} ms`;
  }

  private static fateOf(event: Event): string {
    return event.defaultPrevented ? "prevented" : "unprevented";
  }

  private static pixels(values: readonly number[]): string {
    return values.map(value => String(Math.round(value * 100) / 100)).join(" ");
  }

  private static nameOf(target: EventTarget | null): string {
    if (target === document)
      return "the document";
    if (!(target instanceof Element))
      return String(target);
    const classes = target.getAttribute("class")?.trim() ?? String.empty;
    return classes === String.empty ? target.tagName : `${target.tagName}.${classes.split(/\s+/u).join(".")}`;
  }
}

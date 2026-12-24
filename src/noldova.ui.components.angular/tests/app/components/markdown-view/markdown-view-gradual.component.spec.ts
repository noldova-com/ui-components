/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, PLATFORM_ID, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MarkdownViewComponent } from "../../../../src/app/components/markdown-view/markdown-view.component";
import { ClockTokens } from "../../../../src/app/models/clock-tokens";
import { ShellRunBlocks } from "../../../../src/app/models/shell-run-blocks";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { DomFixture } from "../../../fixtures/dom.fixture";
import { TestTimeSource } from "../../../fixtures/test-time-source";

@Component({
  imports: [MarkdownViewComponent],
  template: `<nol-markdown-view [text]="text()" [streaming]="streaming()" [gradual]="gradual()" [fromEnd]="fromEnd()" [shellRuns]="true" (shellRun)="runs.push($event.block)" />`,
  styles: ":host { display: block; height: 10rem; overflow: auto; }"
})
class MarkdownGradualHostComponent {
  public readonly text: WritableSignal<string> = signal(String.empty);
  public readonly streaming: WritableSignal<boolean> = signal(false);
  public readonly gradual: WritableSignal<boolean> = signal(true);
  public readonly fromEnd: WritableSignal<boolean> = signal(false);
  public readonly runs: number[] = [];
}

class WholeCase {
  public readonly when: string;
  public readonly change: (component: MarkdownGradualHostComponent) => void;

  public constructor(when: string, change: (component: MarkdownGradualHostComponent) => void) {
    this.when = when;
    this.change = change;
  }
}

class PaceCase {
  public readonly name: string;
  public readonly took: number;
  public readonly counts: readonly number[];

  public constructor(name: string, took: number, counts: readonly number[]) {
    this.name = name;
    this.took = took;
    this.counts = counts;
  }
}

class LargeBlockCase {
  public readonly name: string;
  public readonly text: string;
  public readonly partSelector: string;
  public readonly partCount: number;

  public constructor(name: string, text: string, partSelector: string, partCount: number) {
    this.name = name;
    this.text = text;
    this.partSelector = partSelector;
    this.partCount = partCount;
  }
}

describe("MarkdownViewComponent, drawn a piece at a time", () => {
  let fixture: ComponentFixture<MarkdownGradualHostComponent>;
  let time: TestTimeSource;

  beforeEach(() => {
    time = new TestTimeSource();
    TestBed.configureTestingModule({ providers: [provideMarkdown(), { provide: ClockTokens.timeSource, useValue: time }] });
  });

  afterEach(() => getSelection()?.removeAllRanges());

  const paragraphs = (count: number, name: string = "Paragraph"): string => Array.from({ length: count }, (_, index) => `${name} ${index} with **bold** text.`).join("\n\n");
  const host = (): HTMLElement => DomFixture.host(fixture);
  const shown = (): HTMLElement[] => [...host().querySelectorAll<HTMLElement>(".nol-markdown-block-run > *")];
  const textsOf = (blocks: readonly HTMLElement[]): (string | null)[] => blocks.map(t => t.textContent);
  const paragraphTexts = (count: number, name: string = "Paragraph"): string[] => Array.from({ length: count }, (_, index) => `${name} ${index} with bold text.`);

  async function changeAsync(change: (component: MarkdownGradualHostComponent) => void): Promise<void> {
    change(fixture.componentInstance);
    await fixture.whenStable();
  }

  async function renderAsync(text: string, change: (component: MarkdownGradualHostComponent) => void = () => undefined): Promise<void> {
    fixture = TestBed.createComponent(MarkdownGradualHostComponent);
    fixture.componentInstance.text.set(text);
    await changeAsync(change);
  }

  async function frameAsync(): Promise<number> {
    time.runFrames();
    await fixture.whenStable();
    return shown().length;
  }

  async function restAsync(took: number = 0): Promise<number[]> {
    const counts: number[] = [];
    while (time.frameCount > 0) {
      time.jump(took);
      counts.push(await frameAsync());
    }
    return counts;
  }

  it("shows the first piece at once, more than the view's box holds, then one more every frame until the whole text shows in order", async () => {
    await renderAsync(paragraphs(200));
    const first = shown().length;
    const isFilled = host().scrollHeight > host().clientHeight;
    const rest = await restAsync();

    expect([first, isFilled, rest, time.frameCount]).toEqual([80, true, [160, 200], 0]);
    expect(textsOf(shown())).toEqual(paragraphTexts(200));
  });

  for (const pace of [new PaceCase("larger with every frame while the frames are short", 10, [160, 320, 640, 1_000]), new PaceCase("as large as the first while the frames are long", 200, [160, 240, 320, 400, 480, 560, 640, 720, 800, 880, 960, 1_000])])
    it(`adds pieces that are ${pace.name}`, async () => {
      await renderAsync(paragraphs(1_000));

      expect(await restAsync(pace.took)).toEqual(pace.counts);
    });

  it("puts every block of its drawn text where a view that isn't gradual puts it", async () => {
    const text = Array.from({ length: 60 }, (_, index) => `## Title ${index}\n\nText.\n\n- one\n- two\n\n> Quote\n\n| a |\n| --- |\n| 1 |\n\n\`\`\`\nline\n\`\`\``).join("\n\n");
    const placesAsync = async (): Promise<number[][]> => {
      await restAsync();
      const top = DomFixture.one(host(), ".nol-markdown-view").getBoundingClientRect().top;
      return shown().map(t => t.getBoundingClientRect()).map(t => [t.top - top, t.left, t.width, t.height]);
    };
    await renderAsync(text, t => t.gradual.set(false));
    const whole = await placesAsync();
    await renderAsync(text);

    expect(whole.length).toBe(420);
    expect(await placesAsync()).toEqual(whole);
  });

  it("keeps each block it has drawn when a piece is added", async () => {
    await renderAsync(paragraphs(200));
    const first = shown();
    await restAsync();

    expect(shown().slice(0, first.length).every((t, i) => t === first[i])).toBe(true);
  });

  for (const whole of [
    new WholeCase("not asked to draw it in pieces", t => t.gradual.set(false)),
    new WholeCase("its text streams", t => t.streaming.set(true))
  ])
    it(`draws a long text whole at once when ${whole.when}`, async () => {
      await renderAsync(paragraphs(200), whole.change);

      expect([shown().length, time.frameCount]).toEqual([200, 0]);
    });

  it("draws a long text whole outside a browser, as when a page is prerendered", async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: "server" }] });
    await renderAsync(paragraphs(200));

    expect([shown().length, time.frameCount]).toEqual([200, 0]);
  });

  it("keeps a text whole that streamed to its end", async () => {
    await renderAsync(paragraphs(200), t => t.streaming.set(true));
    await changeAsync(t => t.streaming.set(false));

    expect([shown().length, time.frameCount]).toEqual([200, 0]);
  });

  it("stops drawing when it closes halfway", async () => {
    await renderAsync(paragraphs(400));
    await frameAsync();
    const waiting = time.frameCount;
    fixture.destroy();

    expect([waiting, time.frameCount]).toEqual([1, 0]);
  });

  it("shows only the new text when its text is replaced halfway, from the new one's first piece on", async () => {
    await renderAsync(paragraphs(400));
    await frameAsync();
    await changeAsync(t => t.text.set(paragraphs(400, "Other")));
    const first = textsOf(shown());
    const rest = await restAsync();

    expect([first, rest]).toEqual([paragraphTexts(80, "Other"), [240, 400]]);
    expect(textsOf(shown())).toEqual(paragraphTexts(400, "Other"));
  });

  it("keeps what it shows when its text grows halfway", async () => {
    await renderAsync(paragraphs(300));
    await frameAsync();
    await changeAsync(t => t.text.set(paragraphs(350)));

    expect([shown().length, await restAsync()]).toEqual([160, [320, 350]]);
  });

  it("keeps the selection and the scroll position while the rest is added", async () => {
    await renderAsync(paragraphs(400));
    const [start, end] = [DomFixture.at(shown(), 20), DomFixture.at(shown(), 24)];
    host().scrollTop = start.offsetTop;
    getSelection()?.setBaseAndExtent(start, 0, end, end.childNodes.length);
    const before = [getSelection()?.toString(), host().scrollTop, start.getBoundingClientRect().top];
    const steps: unknown[] = [];
    while (time.frameCount > 0) {
      await frameAsync();
      steps.push([getSelection()?.toString(), host().scrollTop, start.getBoundingClientRect().top]);
    }

    expect(before[0]).toContain("Paragraph 22 with bold text.");
    expect(before[1]).toBeGreaterThan(0);
    expect(steps).toEqual([before, before, before]);
  });

  for (const large of [
    new LargeBlockCase("code block", ["```", ...Array.from({ length: 600 }, (_, index) => `line ${index}`), "```"].join("\n"), ".nol-code-line", 600),
    new LargeBlockCase("table", ["| a | b |", "| --- | --- |", ...Array.from({ length: 200 }, (_, index) => `| ${index} | cell |`)].join("\n"), "tbody tr", 200),
    new LargeBlockCase("list", Array.from({ length: 300 }, (_, index) => `- item ${index}`).join("\n"), "li", 300)
  ])
    it(`draws a ${large.name} larger than a piece whole, in a frame of its own`, async () => {
      await renderAsync(`Before.\n\n${large.text}\n\nAfter.`);
      const parts = [host().querySelectorAll(large.partSelector).length];
      const counts = [shown().length];
      while (time.frameCount > 0) {
        counts.push(await frameAsync());
        parts.push(host().querySelectorAll(large.partSelector).length);
      }

      expect(parts).toEqual([0, large.partCount, large.partCount]);
      expect(counts.length).toBe(3);
    });

  describe("from its end", () => {
    const mark = (): boolean => DomFixture.one(host(), ".nol-markdown-view").hasAttribute("data-nol-fills-above");

    it("shows the last blocks at once, then one piece more above them every frame, each block kept as it was drawn, until the whole text shows in order", async () => {
      await renderAsync(paragraphs(450), t => t.fromEnd.set(true));
      const first = shown();
      const counts = [first.length];
      const marks = [mark()];
      while (time.frameCount > 0) {
        time.jump(200);
        counts.push(await frameAsync());
        marks.push(mark());
      }

      expect([counts, marks]).toEqual([[150, 250, 350, 450, 450], [true, true, true, true, false]]);
      expect(shown().slice(-150).every((t, i) => t === first[i])).toBe(true);
      expect(textsOf(shown())).toEqual(paragraphTexts(450));
    });

    it("goes on as it began when it's no longer asked for halfway, and starts over from the end asked for once its text is replaced", async () => {
      await renderAsync(paragraphs(450), t => t.fromEnd.set(true));
      await changeAsync(t => t.fromEnd.set(false));
      const kept = textsOf(shown());
      await changeAsync(t => t.text.set(paragraphs(451)));
      const grown = textsOf(shown());
      await changeAsync(t => t.text.set(paragraphs(450, "Other")));

      expect([kept, grown, textsOf(shown())]).toEqual([paragraphTexts(450).slice(300), paragraphTexts(451).slice(300), paragraphTexts(80, "Other")]);
    });

    it("goes on from its start when the end is asked for halfway, also as the text grows", async () => {
      await renderAsync(paragraphs(450));
      const first = textsOf(shown());
      await changeAsync(t => t.fromEnd.set(true));
      await changeAsync(t => t.text.set(paragraphs(451)));

      expect([first, textsOf(shown())]).toEqual([paragraphTexts(450).slice(0, 80), paragraphTexts(451).slice(0, 80)]);
    });

    it("draws a short text whole at once, with nothing to fill in", async () => {
      await renderAsync(paragraphs(20), t => t.fromEnd.set(true));

      expect([shown().length, time.frameCount, mark()]).toEqual([20, 0, false]);
    });

    it("keeps the selection in the last blocks, and their places from the end, while the rest comes in above, a heading first in a piece too", async () => {
      const text = Array.from({ length: 450 }, (_, index) => index % 100 === 0 ? `## Title ${index}` : `Paragraph ${index}.`).join("\n\n");
      await renderAsync(text, t => t.fromEnd.set(true));
      const [start, end] = [DomFixture.at(shown(), 201), DomFixture.at(shown(), 203)];
      const title = DomFixture.at(shown(), 0);
      getSelection()?.setBaseAndExtent(start, 0, end, end.childNodes.length);
      const bottom = (): number => DomFixture.one(host(), ".nol-markdown-view").getBoundingClientRect().bottom;
      const placeOf = (block: HTMLElement): number => Math.round((bottom() - block.getBoundingClientRect().bottom) * 100);
      const read = (): unknown[] => [getSelection()?.toString(), ...[title, start, end].map(placeOf)];
      const before = read();
      const steps: unknown[] = [];
      while (time.frameCount > 0) {
        await frameAsync();
        steps.push(read());
      }

      expect([before[0], title.textContent]).toEqual([expect.stringContaining("Paragraph 402."), "Title 200"]);
      expect(steps.length).toBeGreaterThan(1);
      expect(steps.every(t => JSON.stringify(t) === JSON.stringify(before))).toBe(true);
    });

    it("no longer counts the code blocks it hasn't drawn once it goes away halfway", async () => {
      const blocks = new ShellRunBlocks();
      const counted = vi.spyOn(blocks, "setUndrawn");
      TestBed.configureTestingModule({ providers: [{ provide: ShellRunBlocks, useValue: blocks }] });
      await renderAsync(["```sh\nfirst\n```", paragraphs(450)].join("\n\n"), t => t.fromEnd.set(true));
      fixture.destroy();

      expect(counted.mock.calls.map(([, count]) => count).slice(-2)).toEqual([1, 0]);
    });

    it("gives a code block the index it has in the whole text, before and after the blocks above it are drawn", async () => {
      await renderAsync(["```sh\nfirst\n```", paragraphs(450), "```sh\nlast\n```"].join("\n\n"), t => t.fromEnd.set(true));
      const runLast = (): void => DomFixture.present([...host().querySelectorAll<HTMLElement>("button[aria-label^='Run']")].at(-1)).click();
      runLast();
      await restAsync();
      runLast();

      expect(fixture.componentInstance.runs).toEqual([1, 1]);
    });
  });
});

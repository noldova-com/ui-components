/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { page, userEvent } from "vitest/browser";

import { SiteQuestionComponent } from "../../../../src/app/components/site-questions/site-question.component";
import { SiteQuestionsComponent } from "../../../../src/app/components/site-questions/site-questions.component";
import { ThemeMode } from "../../../../src/app/enums/theme-mode";
import { DefaultTheme } from "../../../../src/app/models/default-theme";
import { SiteAction } from "../../../../src/app/models/site-action";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [SiteQuestionComponent, SiteQuestionsComponent],
  template: `
    <nol-site-questions class="first" [eyebrow]="eyebrow()" title="Questions, answered." headingId="questions-title" [copy]="copy()" [link]="link()">
      <nol-site-question question="Is it free?">Yes, and its code is <a class="answer-link" href="https://github.com/noldova-com">on GitHub</a>.</nol-site-question>
      <nol-site-question question="Which systems does it run on?">Windows, macOS and Linux.</nol-site-question>
      <nol-site-question><span nolSiteQuestionText>What does <kbd>Ctrl+Z</kbd> undo?</span>The last commit, with <kbd class="answer-key">Ctrl+Z</kbd>.</nol-site-question>
    </nol-site-questions>
    <nol-site-questions class="second" title="More questions" headingId="more-title">
      <nol-site-question question="Another list?"><p class="answer-first">Its own.</p><p class="answer-last">In two paragraphs.</p></nol-site-question>
    </nol-site-questions>
    <nol-site-question class="alone" question="Outside a list?">It opens on its own.</nol-site-question>
  `
})
class SiteQuestionsHostComponent {
  public readonly eyebrow = signal<string | null>("Questions");
  public readonly copy = signal<string | null>("What people ask before they start.");
  public readonly link = signal<SiteAction | null>(new SiteAction("Read the getting started guide", "/docs/", "arrow_outward"));
}

describe("SiteQuestionsComponent", () => {
  const windowWidth = window.innerWidth;
  const windowHeight = window.innerHeight;
  let fixture: ComponentFixture<SiteQuestionsHostComponent>;

  async function renderAsync(change: (host: SiteQuestionsHostComponent) => void = () => undefined, mode: ThemeMode = ThemeMode.Light): Promise<void> {
    AppearanceFixture.apply(DefaultTheme.theme, mode);
    document.documentElement.setAttribute("data-nol-theme-mode", mode);
    fixture = TestBed.createComponent(SiteQuestionsHostComponent);
    change(fixture.componentInstance);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const questions = (): HTMLElement => DomFixture.one(DomFixture.host(fixture), "nol-site-questions.first");
  const part = (selector: string): HTMLElement => DomFixture.one(questions(), selector);
  const details = (root: ParentNode = questions()): HTMLDetailsElement[] => DomFixture.allOf(root, "details", HTMLDetailsElement);
  const detail = (index: number): HTMLDetailsElement => DomFixture.at(details(), index);
  const summary = (index: number): HTMLElement => DomFixture.one(detail(index), "summary");
  const chevron = (index: number): HTMLElement => DomFixture.one(detail(index), ".nol-site-question-icon");
  const box = (element: Element): DOMRect => element.getBoundingClientRect();
  const rem = (value: number): number => AppearanceFixture.toPixels(value);
  const color = (mode: ThemeMode, key: string): string => AppearanceFixture.readColor(DefaultTheme.theme, mode, key);
  // How far the chevron is turned, in degrees, from its transform's matrix.
  const turn = (index: number): number => {
    const matrix = new DOMMatrix(getComputedStyle(chevron(index)).transform);
    return Math.round(Math.atan2(matrix.b, matrix.a) * 180 / Math.PI);
  };

  afterEach(async () => {
    AppearanceFixture.reset();
    document.documentElement.removeAttribute("data-nol-theme-mode");
    await page.viewport(windowWidth, windowHeight);
  });

  it("is a region named by its title, with the line above, the copy, the link and the questions it holds, all closed", async () => {
    await renderAsync();

    expect([part("section").getAttribute("aria-labelledby"), part("h2").id, part("h2").textContent?.trim(), part(".nol-site-eyebrow").textContent?.trim()]).toEqual([
      "questions-title", "questions-title", "Questions, answered.", "Questions"]);
    expect([part(".nol-site-questions-copy").textContent?.trim(), part(".nol-site-questions-link").textContent, part(".nol-site-questions-link").getAttribute("href")]).toEqual([
      "What people ask before they start.", "Read the getting started guidearrow_outward", "/docs/"]);
    expect(details().map(t => [DomFixture.one(t, ".nol-site-question-text").textContent?.trim(), t.open])).toEqual([
      ["Is it free?", false], ["Which systems does it run on?", false], ["What does Ctrl+Z undo?", false]]);
    expect(details().map(t => DomFixture.one(t, ".nol-site-question-icon").getAttribute("aria-hidden"))).toEqual(["true", "true", "true"]);
  });

  it("draws the title and the questions alone when it has no line above, copy or link", async () => {
    await renderAsync(t => {
      t.eyebrow.set(null);
      t.copy.set(null);
      t.link.set(null);
    });

    expect([".nol-site-eyebrow", ".nol-site-questions-copy", ".nol-site-questions-link"].map(t => DomFixture.maybe(questions(), t))).toEqual([null, null, null]);
    expect(details()).toHaveLength(3);
  });

  it("gives a list's questions one name, another list's another, and a question outside a list none", async () => {
    await renderAsync();
    const first = details().map(t => t.getAttribute("name"));
    const second = details(DomFixture.one(DomFixture.host(fixture), "nol-site-questions.second")).map(t => t.getAttribute("name"));
    const alone = DomFixture.one(DomFixture.host(fixture), "nol-site-question.alone details");

    expect([new Set(first).size, first[0]?.startsWith("nol-site-questions-"), second.length, second[0] === first[0], alone.hasAttribute("name")]).toEqual([1, true, 1, false, false]);
  });

  it("opens one question at a time, and turns the open one's chevron up", async () => {
    await renderAsync();

    await userEvent.click(summary(0));
    await DomChangeFixture.untilAsync(() => expect(turn(0)).toBe(180));

    expect([details().map(t => t.open), turn(1)]).toEqual([[true, false, false], 0]);

    await userEvent.click(summary(1));
    await DomChangeFixture.untilAsync(() => expect([turn(0), turn(1)]).toEqual([0, 180]));

    expect(details().map(t => t.open)).toEqual([false, true, false]);

    await userEvent.click(summary(1));

    expect(details().map(t => t.open)).toEqual([false, false, false]);
  });

  it("keeps one question open at a time where the browser ignores their name, and opens a question outside a list on its own", async () => {
    await renderAsync();
    for (const question of details())
      question.removeAttribute("name");
    const alone = DomFixture.oneOf(DomFixture.host(fixture), "nol-site-question.alone details", HTMLDetailsElement);

    await userEvent.click(summary(0));
    await DomChangeFixture.untilAsync(() => expect(details().map(t => t.open)).toEqual([true, false, false]));
    await userEvent.click(summary(2));
    await DomChangeFixture.untilAsync(() => expect(details().map(t => t.open)).toEqual([false, false, true]));
    await userEvent.click(DomFixture.one(alone, "summary"));
    await DomChangeFixture.untilAsync(() => expect(alone.open).toBe(true));

    expect(details().map(t => t.open)).toEqual([false, false, true]);
  });

  for (const mode of AppearanceFixture.modes) {
    it(`draws an answer's projected links in the accent color, underlined, and its other projected content in the answer, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      await userEvent.click(summary(0));
      const link = DomFixture.one(detail(0), ".answer-link");
      const style = getComputedStyle(link);

      expect([DomFixture.one(detail(0), ".nol-site-question-answer").textContent?.trim(), style.color, style.textDecorationLine]).toEqual([
        "Yes, and its code is on GitHub.", color(mode, "accent"), "underline"]);
      expect(DomFixture.closest(DomFixture.one(detail(2), ".answer-key"), "div").className).toBe("nol-site-question-answer");
      expect(DomFixture.maybe(DomFixture.one(detail(2), ".nol-site-question-answer"), "[nolSiteQuestionText]")).toBeNull();
    });

    it(`sets projected paragraphs flush under the question and the answer's padding after the last one, ${mode}`, async () => {
      await renderAsync(undefined, mode);
      const question = DomFixture.oneOf(DomFixture.host(fixture), "nol-site-questions.second details", HTMLDetailsElement);
      await userEvent.click(DomFixture.one(question, "summary"));
      const answer = box(DomFixture.one(question, ".nol-site-question-answer"));
      const first = box(DomFixture.one(question, ".answer-first"));
      const last = box(DomFixture.one(question, ".answer-last"));

      AppearanceFixture.expectPixels(answer.top - box(DomFixture.one(question, "summary")).bottom, 0);
      AppearanceFixture.expectPixels(first.top, answer.top);
      AppearanceFixture.expectPixels(answer.bottom - last.bottom, rem(1));
      AppearanceFixture.expectPixels(last.top - first.bottom, Number.parseFloat(getComputedStyle(DomFixture.one(question, ".answer-first")).fontSize));
    });

    it(`draws the line above and the link in the accent color, the title in the title color, the copy and the chevrons muted and the questions in the text color, ${mode}`, async () => {
      await renderAsync(undefined, mode);

      expect([getComputedStyle(part(".nol-site-eyebrow")).color, getComputedStyle(part("h2")).color, getComputedStyle(part(".nol-site-questions-copy")).color,
        getComputedStyle(part(".nol-site-questions-link")).color, getComputedStyle(summary(0)).color, getComputedStyle(chevron(0)).color]).toEqual([
        color(mode, "accent"), color(mode, "setting-title"), color(mode, "text-muted"), color(mode, "accent"), color(mode, "text"), color(mode, "text-muted")]);
    });

    for (const width of [1280, 375]) {
      it(`sets the questions in the right half, their text in line with the content, or under the copy on a phone, at ${width} pixels, ${mode}`, async () => {
        await page.viewport(width, 900);
        await renderAsync(undefined, mode);
        await userEvent.click(summary(0));
        const outer = questions().getBoundingClientRect();
        const block = box(part("section"));
        const phone = width < 760;
        const head = box(part(".nol-site-questions-head"));
        const list = box(part(".nol-site-questions-list"));
        const row = box(summary(0));
        const text = box(DomFixture.one(summary(0), ".nol-site-question-text"));
        const answer = box(DomFixture.one(detail(0), ".nol-site-question-answer"));
        const inset = rem(phone ? 1.25 : 1.5);

        AppearanceFixture.expectPixels(block.width, Math.min(rem(75), outer.width - 2 * rem(phone ? 1.25 : 2.5)));
        AppearanceFixture.expectPixels(head.left, block.left);
        AppearanceFixture.expectPixels(row.height, rem(4.4375));
        AppearanceFixture.expectPixels(text.left - row.left, inset);
        // The open question's chevron may still be turning, which widens its box but keeps its centre where it is.
        const turning = box(chevron(0));
        AppearanceFixture.expectPixels(row.right - (turning.left + turning.width / 2), inset - rem(0.5) + Number.parseFloat(getComputedStyle(chevron(0)).width) / 2);
        AppearanceFixture.expectPixels(Number.parseFloat(getComputedStyle(DomFixture.one(detail(0), ".nol-site-question-answer")).paddingLeft), inset);
        AppearanceFixture.expectPixels(box(detail(1)).top - answer.bottom, rem(0.9375));
        AppearanceFixture.expectPixels(list.top - head.top, phone ? head.height + rem(2.4375) : 0);
        if (phone) {
          AppearanceFixture.expectPixels(text.left, block.left);
          AppearanceFixture.expectPixels(list.width, block.width + 2 * inset);
        } else {
          AppearanceFixture.expectPixels(text.left, block.left + block.width / 2);
          AppearanceFixture.expectPixels(list.right - inset, block.right);
          AppearanceFixture.expectPixels(head.width, block.width / 2 - rem(1.875));
        }
      });
    }
  }
});

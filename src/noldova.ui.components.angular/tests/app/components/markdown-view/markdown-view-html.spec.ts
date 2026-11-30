/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import MarkdownIt from "markdown-it";

import { MarkdownViewComponent } from "../../../../src/app/components/markdown-view/markdown-view.component";
import { provideMarkdown } from "../../../../src/app/services/provide-markdown";
import { DomFixture } from "../../../fixtures/dom.fixture";

@Component({
  imports: [MarkdownViewComponent],
  template: `<nol-markdown-view [text]="text()" />`
})
class MarkdownHtmlHostComponent {
  public readonly text: WritableSignal<string> = signal(String.empty);
}

describe("MarkdownViewComponent's writes of HTML", () => {
  let fixture: ComponentFixture<MarkdownHtmlHostComponent>;

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideMarkdown()] }));

  afterEach(() => vi.restoreAllMocks());

  const all = (selector: string): HTMLElement[] => [...DomFixture.one(DomFixture.host(fixture), ".nol-markdown-view").querySelectorAll<HTMLElement>(selector)];
  const textsOf = (selector: string): (string | null)[] => all(selector).map(t => t.textContent);

  it("builds its elements without render() or innerHTML, keeps raw HTML as text, and shows an image of any address as its alt text", async () => {
    const render = vi.spyOn(MarkdownIt.prototype, "render");
    const renderInline = vi.spyOn(MarkdownIt.prototype, "renderInline");
    const innerHtml = vi.spyOn(Element.prototype, "innerHTML", "set");
    const outerHtml = vi.spyOn(Element.prototype, "outerHTML", "set");
    const adjacentHtml = vi.spyOn(Element.prototype, "insertAdjacentHTML");

    fixture = TestBed.createComponent(MarkdownHtmlHostComponent);
    fixture.componentInstance.text.set("<script>document.body.dataset['ran'] = 'yes'</script>\n\nA <b>bold</b> <img src=x onerror=\"document.body.dataset['ran'] = 'yes'\"> "
      + "![a cat](https://example.com/cat.png) ![j](javascript:alert(1)) ![d](data:text/html,x) ![f](file:///etc/hosts) ![e]()");
    await fixture.whenStable();

    expect([render, renderInline, innerHtml, outerHtml, adjacentHtml].map(t => t.mock.calls.length)).toEqual([0, 0, 0, 0, 0]);
    expect([all("script, img, b, .nol-markdown-image").length, document.body.dataset["ran"], textsOf("p")]).toEqual([0, undefined, [
      "<script>document.body.dataset['ran'] = 'yes'</script>",
      "A <b>bold</b> <img src=x onerror=\"document.body.dataset['ran'] = 'yes'\"> a cat j d f e"
    ]]);
  });
});

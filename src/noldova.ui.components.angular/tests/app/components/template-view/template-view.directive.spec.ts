/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Component, type WritableSignal, signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import type {} from "@vitest/browser-playwright";
import { cdp } from "vitest/browser";

import { TemplateViewDirective } from "../../../../src/app/components/template-view/template-view.directive";
import { VirtualListComponent } from "../../../../src/app/components/virtual-list/virtual-list.component";
import { VirtualRowDirective } from "../../../../src/app/components/virtual-list/virtual-row.directive";
import { ArrayVirtualListSource } from "../../../../src/app/models/array-virtual-list-source";
import { AppearanceFixture } from "../../../../src/testing/services/appearance-fixture";
import { DomChangeFixture } from "../../../fixtures/dom-change.fixture";
import { DomFixture } from "../../../fixtures/dom.fixture";

class Line {
  public readonly key: string;
  public readonly text: string;

  public constructor(key: string, text: string) {
    this.key = key;
    this.text = text;
  }
}

@Component({
  imports: [VirtualListComponent, VirtualRowDirective],
  template: `
    <nol-virtual-list label="Lines" [source]="source">
      <ng-template [nolVirtualRow]="source" let-line let-index="index"><div class="line" [attr.data-index]="index">{{ line.text }}</div></ng-template>
    </nol-virtual-list>
  `,
  styles: "nol-virtual-list { width: 400px; height: 300px; } .line { height: 20px; }"
})
class LinesHostComponent {
  public readonly source: ArrayVirtualListSource<Line> = new ArrayVirtualListSource([new Line("a", "First"), new Line("b", "Second")], t => t.key, 20);
}

@Component({
  imports: [TemplateViewDirective],
  template: `
    <ng-template #plain let-line let-index="index"><p>{{ index }} {{ line.text }}</p></ng-template>
    <ng-template #strong let-line><b>{{ line.text }}</b></ng-template>
    <ng-container [nolTemplateView]="isStrong() ? strong : plain" [nolTemplateViewContext]="{ $implicit: line(), index: index() }" />
  `
})
class TemplateHostComponent {
  public readonly index: WritableSignal<number> = signal(1);
  public readonly isStrong: WritableSignal<boolean> = signal(false);
  public readonly line: WritableSignal<Line> = signal(new Line("a", "one"));
}

describe("TemplateViewDirective", () => {
  beforeEach(() => AppearanceFixture.apply());
  afterEach(() => AppearanceFixture.reset());

  async function isCollectedAsync(line: WeakRef<Line>): Promise<boolean> {
    for (let attempt = 0; attempt < 50; attempt++) {
      await cdp().send("HeapProfiler.collectGarbage");
      if (Object.isUndefined(line.deref()))
        return true;
    }
    return false;
  }

  it("lets go of a list's item once its row shows the item's next version", async () => {
    const fixture: ComponentFixture<LinesHostComponent> = TestBed.createComponent(LinesHostComponent);
    const texts = (): readonly (string | null)[] => [...DomFixture.host(fixture).querySelectorAll(".line")].map(t => t.textContent);
    await DomChangeFixture.untilAsync(() => expect(texts()).toEqual(["First", "Second"]));
    const row = DomFixture.one(DomFixture.host(fixture), "[data-index='1']");
    const replaceAsync = async (text: string): Promise<WeakRef<Line>> => {
      const line = new Line("b", text);
      fixture.componentInstance.source.replace(1, [line]);
      await DomChangeFixture.untilAsync(() => expect(texts()).toEqual(["First", text]));
      return new WeakRef(line);
    };

    const earlier = await replaceAsync("Second, longer");
    const last = await replaceAsync("Second, done");

    expect(await isCollectedAsync(earlier)).toBe(true);
    expect(last.deref()?.text).toBe("Second, done");
    expect(DomFixture.one(DomFixture.host(fixture), "[data-index='1']")).toBe(row);
    fixture.destroy();
  });

  it("shows new values in the elements it has, keeps none of the earlier ones, and draws again only for another template", async () => {
    const fixture: ComponentFixture<TemplateHostComponent> = TestBed.createComponent(TemplateHostComponent);
    await fixture.whenStable();
    const host = DomFixture.host(fixture);
    const drawn = DomFixture.one(host, "p");
    const texts = [drawn.textContent];
    const earlier = new WeakRef(fixture.componentInstance.line());

    fixture.componentInstance.line.set(new Line("a", "two"));
    fixture.componentInstance.index.set(2);
    await fixture.whenStable();
    texts.push(drawn.textContent);
    const isKept = DomFixture.one(host, "p") === drawn;
    const isLetGo = await isCollectedAsync(earlier);
    fixture.componentInstance.isStrong.set(true);
    await fixture.whenStable();

    expect(texts).toEqual(["1 one", "2 two"]);
    expect(isKept).toBe(true);
    expect(isLetGo).toBe(true);
    expect([...host.querySelectorAll("p, b")].map(t => t.outerHTML.includes("two") && t.tagName)).toEqual(["B"]);
    fixture.destroy();
  });
});

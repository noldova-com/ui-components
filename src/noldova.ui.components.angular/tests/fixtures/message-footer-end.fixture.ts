/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type ComponentFixture, TestBed } from "@angular/core/testing";

import { MessageLayout } from "../../src/app/enums/message-layout";
import { AppearanceFixture } from "../../src/testing/services/appearance-fixture";
import { DomFixture } from "./dom.fixture";
import { FooterEndHostComponent } from "./footer-end-host.component";
import { PartBox } from "./part-box.fixture";
import { RestingOpacityFixture } from "./resting-opacity.fixture";

export class MessageFooterEndFixture {
  private static readonly ITEMS: readonly string[] = ["stats", "stop"];
  private static readonly NAMED: readonly string[] = ["rewind", "nol-message-copy", "stats", "stop"];
  public readonly fixture: ComponentFixture<FooterEndHostComponent>;
  public readonly host: FooterEndHostComponent;

  private constructor(fixture: ComponentFixture<FooterEndHostComponent>) {
    this.fixture = fixture;
    this.host = fixture.componentInstance;
  }

  public static async renderAsync(change: (host: FooterEndHostComponent) => void = () => undefined): Promise<MessageFooterEndFixture> {
    const footer = new MessageFooterEndFixture(TestBed.createComponent(FooterEndHostComponent));
    await footer.changeAsync(change);
    return footer;
  }

  public static holderOf(layout: MessageLayout): string {
    return layout === MessageLayout.Row ? ".nol-message-tools" : ".nol-message-footer";
  }

  public static middle(box: DOMRect): number {
    return box.top + box.height / 2;
  }

  public get element(): HTMLElement {
    return DomFixture.host(this.fixture);
  }

  public get toolsWidth(): string {
    return this.find("nol-message").style.getPropertyValue("--nol-message-tools-width");
  }

  public find(selector: string): HTMLElement {
    return DomFixture.one(this.element, selector);
  }

  public maybe(selector: string): HTMLElement | null {
    return DomFixture.maybe(this.element, selector);
  }

  public rect(selector: string): DOMRect {
    return this.find(selector).getBoundingClientRect();
  }

  public boxesOf(selectors: readonly string[]): PartBox[] {
    return selectors.map(t => PartBox.of(this.rect(t)));
  }

  public childrenOf(selector: string): string[] {
    return [...this.find(selector).children].map(t => MessageFooterEndFixture.ITEMS.find(u => t.classList.contains(u)) ?? t.classList[0] ?? t.localName);
  }

  public nameOf(): string {
    return MessageFooterEndFixture.NAMED.find(t => document.activeElement?.classList.contains(t) === true) ?? "other";
  }

  public async changeAsync(change: (host: FooterEndHostComponent) => void): Promise<void> {
    change(this.host);
    await this.fixture.whenStable();
  }

  // Waits for each resting opacity in turn, on the style, failing naming every read if the first read after the change doesn't show it.
  public async restingOpacitiesAsync(layout: MessageLayout): Promise<string[]> {
    const park = await AppearanceFixture.parkPointerAsync();
    const holder = MessageFooterEndFixture.holderOf(layout);
    try {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur();
      const shown = await RestingOpacityFixture.atAsync(() => this.find(holder), "1");
      await this.changeAsync(t => t.stops.set(false));
      const hidden = await RestingOpacityFixture.atAsync(() => this.find(holder), "0");
      await this.changeAsync(t => t.stops.set(true));
      return [shown, hidden, await RestingOpacityFixture.atAsync(() => this.find(holder), "1")];
    } finally {
      park.remove();
    }
  }

  public destroy(): void {
    this.fixture.destroy();
  }
}

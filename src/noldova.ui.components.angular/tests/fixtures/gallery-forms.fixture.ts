/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { ComponentFixture } from "@angular/core/testing";

import { GalleryFormsComponent } from "../../src/app/components/gallery/gallery-forms.component";
import { DomFixture } from "./dom.fixture";
import { GalleryFixture } from "./gallery.fixture";

export class GalleryFormsFixture {
  public readonly fixture: ComponentFixture<GalleryFormsComponent>;
  public readonly host: HTMLElement;

  private constructor(fixture: ComponentFixture<GalleryFormsComponent>) {
    this.fixture = fixture;
    this.host = DomFixture.host(fixture);
  }

  public static async showAsync(): Promise<GalleryFormsFixture> {
    return new GalleryFormsFixture(await GalleryFixture.showSectionAsync(GalleryFormsComponent));
  }

  public cell(caption: string): HTMLElement {
    return DomFixture.one(this.host, `nol-gallery-cell[aria-label="${caption}"]`);
  }

  public specimenCell(specimen: string, caption: string): HTMLElement {
    return DomFixture.one(this.host, `.nol-gallery-specimen[aria-label="${specimen}"] nol-gallery-cell[aria-label="${caption}"]`);
  }

  public buttons(selector: string): HTMLButtonElement[] {
    return DomFixture.allOf(this.host, selector, HTMLButtonElement);
  }

  public circleHeight(button: HTMLElement): number {
    return Number.parseFloat(getComputedStyle(button, "::before").height);
  }

  public centreLine(element: Element): number {
    const box = element.getBoundingClientRect();
    return box.top + box.height / 2;
  }

  public bandStart(row: Element): number {
    return row.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(DomFixture.present(row.firstElementChild), "::before").left);
  }

  public bandEnd(row: Element): number {
    return this.bandStart(row) + Number.parseFloat(getComputedStyle(DomFixture.present(row.firstElementChild), "::before").width);
  }

  public inside(element: Element, frame: DOMRect): boolean {
    const box = element.getBoundingClientRect();
    return box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom;
  }
}

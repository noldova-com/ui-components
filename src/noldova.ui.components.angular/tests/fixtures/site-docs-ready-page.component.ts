/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { type AfterViewInit, Component, type ElementRef, type Signal, viewChild } from "@angular/core";

import { SiteDocsFixture } from "./site-docs.fixture";

// A page whose section stands in it from its first render, and which keeps the header height the root has at each scroll to it.
@Component({
  selector: "test-site-docs-ready",
  template: `<div class="nol-site-docs-page-body"><div #heading class="nol-markdown-heading" role="heading" aria-level="2">Ready</div></div>`
})
export class SiteDocsReadyPageComponent implements AfterViewInit {
  public static readonly FRAGMENT: string = "ready";

  private readonly heading: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("heading");

  public readonly heights: string[] = [];

  public ngAfterViewInit(): void {
    this.heading().nativeElement.scrollIntoView = (): void => {
      this.heights.push(document.documentElement.style.getPropertyValue(SiteDocsFixture.HEADER_HEIGHT));
    };
  }
}

/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, ElementRef, type Signal, ViewEncapsulation, input, model, output, viewChild } from "@angular/core";

import "@noldova/context.core";

import { ShellRunState } from "../../enums/shell-run-state.js";
import { CodeBlockElements } from "../../models/code-block-elements.js";
import type { ShellRun } from "../../models/shell-run.js";
import { IconButtonComponent } from "../icon-button/icon-button.component.js";
import { ToolbarItemDirective } from "../toolbar/toolbar-item.directive.js";
import { ToolbarDirective } from "../toolbar/toolbar.directive.js";
import { LazyTooltipDirective } from "../tooltip/lazy-tooltip.directive.js";
import { CodeBlockBehavior } from "./code-block-behavior.js";

// A website's code block: CodeBlockComponent's template, styles and behavior, with LazyTooltipDirective on its toolbar's buttons, so a
// website's start holds neither the tooltip's engine nor the Angular CDK's overlay it brings.
@Component({
  selector: "nol-site-code-block",
  imports: [IconButtonComponent, LazyTooltipDirective, ToolbarDirective, ToolbarItemDirective],
  templateUrl: "./code-block.component.html",
  styleUrl: "./code-block.component.css",
  encapsulation: ViewEncapsulation.None,
  host: {
    "class": "nol-code-block",
    "ngSkipHydration": "true",
    "[class.nol-code-block-wrapped]": "wrapped()",
    "[style.--nol-code-advance-ratio]": "view.advanceRatio()",
    "[style.--nol-code-scrollbar-height]": "view.scrollbarHeight()"
  }
})
export class SiteCodeBlockComponent {
  private readonly text: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("text");
  private readonly body: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("body");
  private readonly advanceOne: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("advanceOne");
  private readonly advanceRun: Signal<ElementRef<HTMLElement>> = viewChild.required<ElementRef<HTMLElement>>("advanceRun");

  public readonly code = input.required<string>();
  public readonly language = input<string | null>(null);
  public readonly wrapped = model<boolean>(false);
  public readonly maxHeight = input<number | null>(null);
  public readonly streaming = input<boolean>(false);
  public readonly runnable = input<boolean>(false);
  public readonly runState = input<ShellRunState>(ShellRunState.Idle);
  public readonly run = output<ShellRun>();

  protected readonly view: CodeBlockBehavior;

  public readonly block: Signal<number>;

  public constructor() {
    this.view = new CodeBlockBehavior(this, new CodeBlockElements(this.text, this.body, this.advanceOne, this.advanceRun));
    this.block = this.view.block;
  }

  protected ngAfterViewInit(): void {
    this.view.draw();
  }
}

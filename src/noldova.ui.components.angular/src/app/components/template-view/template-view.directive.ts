/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import { Directive, type EmbeddedViewRef, type Injector, type TemplateRef, ViewContainerRef, inject, input } from "@angular/core";

// Draws a template with a context that can hold much, such as an item, a diff or an output. Angular's NgTemplateOutlet does the same,
// but keeps the context it had before the current one, and with it an item's earlier version. This one writes the new values over the old ones.
@Directive({ selector: "[nolTemplateView]" })
export class TemplateViewDirective<C extends object> {
  public readonly template = input.required<TemplateRef<C>>({ alias: "nolTemplateView" });
  public readonly context = input.required<C>({ alias: "nolTemplateViewContext" });
  public readonly injector = input<Injector | null>(null, { alias: "nolTemplateViewInjector" });
  private readonly container: ViewContainerRef = inject(ViewContainerRef);
  private drawn: TemplateRef<C> | null = null;
  private view: EmbeddedViewRef<C> | null = null;

  protected ngDoCheck(): void {
    const template = this.template();
    if (template === this.drawn && !Object.isNull(this.view)) {
      Object.assign(this.view.context, this.context());
      return;
    }
    const injector = this.injector();
    this.container.clear();
    this.drawn = template;
    this.view = this.container.createEmbeddedView(template, { ...this.context() }, Object.isNull(injector) ? {} : { injector });
  }
}

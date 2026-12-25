/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgTemplateOutlet } from "@angular/common";
import { Component, LOCALE_ID, type Signal, type TemplateRef, ViewEncapsulation, computed, inject, input } from "@angular/core";
import "@noldova/context.core";

import type { IMessagePartSettings } from "../../interfaces/i-message-part-settings.js";
import { ByteSize } from "../../models/byte-size.js";
import type { MessageAttachment } from "../../models/message-attachment.js";
import type { MessageBlock } from "../../models/message-block.js";
import type { MessagePart } from "../../models/message-part.js";
import type { MessagePartState } from "../../models/message-part-state.js";
import { FileBadgeComponent } from "../file-badge/file-badge.component.js";
import { TooltipDirective } from "../tooltip/tooltip.directive.js";
import { MessageResources } from "./message.resources.js";
import { MessageRunComponent } from "./message-run.component.js";

// One part of a message. It reads what it shows from the message's own signals rather than through an input for each, so an update of a long message
// checks only the parts whose blocks changed, and not every binding of every part.
@Component({
  selector: "div.nol-message-part",
  imports: [FileBadgeComponent, MessageRunComponent, NgTemplateOutlet, TooltipDirective],
  templateUrl: "./message-part.component.html",
  encapsulation: ViewEncapsulation.None
})
export class MessagePartComponent {
  private readonly locale: string = inject(LOCALE_ID);

  // Any new slot gives the message another map of templates, and any text that grows another set of entering blocks. The part takes only its own from
  // each, so it draws again only when these are others.
  protected readonly template: Signal<TemplateRef<unknown> | null> = computed(() => {
    const { slot } = this.part();
    return Object.isNull(slot) ? null : this.state().slotTemplates().get(slot.id) ?? null;
  });
  protected readonly entering: Signal<ReadonlySet<MessageBlock>> = computed(() => {
    const entering = this.state().entering();
    return new Set(this.part().blocks.filter(t => entering.has(t)));
  }, { equal: (before, entering) => before.size === entering.size && [...before].every(t => entering.has(t)) });

  public readonly part = input.required<MessagePart>();
  public readonly state = input.required<MessagePartState>();
  public readonly settings = input.required<IMessagePartSettings>();

  protected sizeOf(attachment: MessageAttachment): string {
    return MessageResources.formatMessageAttachment(attachment.type, ByteSize.textOf(attachment.size, this.locale));
  }
}

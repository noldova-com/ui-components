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

import type { IMessagePartSource } from "../../interfaces/i-message-part-source.js";
import { ByteSize } from "../../models/byte-size.js";
import { MessageAttachment } from "../../models/message-attachment.js";
import type { MessageBlock } from "../../models/message-block.js";
import type { MessagePart } from "../../models/message-part.js";
import { MessageSlot } from "../../models/message-slot.js";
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

  // Any new slot gives the message another map of templates, and the part draws again only when its own is another one.
  protected readonly slot: Signal<TemplateRef<unknown> | null> = computed(() => {
    const block = this.part().blocks.at(0);
    return block instanceof MessageSlot ? this.source().slotTemplates().get(block.id) ?? null : null;
  });

  public readonly part = input.required<MessagePart>();
  public readonly source = input.required<IMessagePartSource>();

  protected isAttachment(block: MessageBlock): block is MessageAttachment {
    return block instanceof MessageAttachment;
  }

  protected sizeOf(attachment: MessageAttachment): string {
    return MessageResources.formatMessageAttachment(attachment.type, ByteSize.textOf(attachment.size, this.locale));
  }
}

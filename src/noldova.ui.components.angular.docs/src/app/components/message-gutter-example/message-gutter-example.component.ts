/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { IconButtonComponent, MessageAuthor, MessageAuthorKind, type MessageBlock, MessageComponent, MessageLayout, MessageSlot, MessageSlotDirective, MessageText, ToolCall,
  ToolCallComponent, ToolCallKind, ToolCallStatus } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-message-gutter-example",
  imports: [IconButtonComponent, MessageComponent, MessageSlotDirective, ToolCallComponent],
  templateUrl: "./message-gutter-example.component.html",
  styleUrl: "./message-gutter-example.component.css"
})
export class MessageGutterExampleComponent {
  protected readonly layouts: typeof MessageLayout = MessageLayout;
  protected readonly guide: MessageAuthor = new MessageAuthor("guide", "Guide", MessageAuthorKind.Agent);
  protected readonly time: Date = new Date();
  protected readonly call: ToolCall = new ToolCall("call-1", "Read the weekly plan", ToolCallKind.Read, ToolCallStatus.Running, { target: "notes/weekly-plan.md", startedAt: new Date() });
  protected readonly blocks: readonly MessageBlock[] = [
    new MessageText("I'm reading this week's plan first."),
    new MessageSlot("call"),
    new MessageText("So far, Monday starts with the release notes, then the review."),
    new MessageSlot("steps")
  ];
}

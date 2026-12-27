/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { MessageAuthor, MessageAuthorKind, type MessageBlock, MessageComponent, MessageLayout, MessageSlot, MessageSlotDirective, MessageText } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-message-joined-example",
  imports: [MessageComponent, MessageSlotDirective],
  templateUrl: "./message-joined-example.component.html",
  styleUrl: "./message-joined-example.component.css"
})
export class MessageJoinedExampleComponent {
  protected readonly layouts: typeof MessageLayout = MessageLayout;
  protected readonly guide: MessageAuthor = new MessageAuthor("guide", "Guide", MessageAuthorKind.Agent);
  protected readonly time: Date = new Date();
  protected readonly first: readonly MessageBlock[] = [new MessageText("I'm reading this week's plan first."), new MessageSlot("steps")];
  protected readonly second: readonly MessageBlock[] = [new MessageText("Monday starts with the release notes, then the review.")];
  protected readonly third: readonly MessageBlock[] = [new MessageText("Tuesday is free, so the guide's pictures fit there.")];
}

/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type Signal, type WritableSignal, computed, signal } from "@angular/core";
import { ButtonComponent, ButtonVariant, MessageAuthor, MessageAuthorKind, type MessageBlock, MessageComponent, MessageSlot, MessageSlotDirective, MessageStatus,
  MessageText } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-message-shown-text-example",
  imports: [ButtonComponent, MessageComponent, MessageSlotDirective],
  templateUrl: "./message-shown-text-example.component.html",
  styleUrl: "./message-shown-text-example.component.css"
})
export class MessageShownTextExampleComponent {
  protected readonly guide: MessageAuthor = new MessageAuthor("guide", "Guide", MessageAuthorKind.Agent);
  protected readonly time: Date = new Date();
  protected readonly streaming: MessageStatus = MessageStatus.Streaming;
  protected readonly secondary: ButtonVariant = ButtonVariant.Secondary;
  protected readonly isOpen: WritableSignal<boolean> = signal(false);
  protected readonly text: WritableSignal<string> = signal("Last week's plan starts with the release notes on Monday, and the pictures follow on Tuesday.");
  protected readonly blocks: Signal<readonly MessageBlock[]> = computed(() => this.isOpen()
    ? [new MessageSlot("steps"), new MessageText(this.text(), false, "plan", true)]
    : [new MessageSlot("steps")]);

  protected write(): void {
    this.text.update(t => `${t} Wednesday is kept free for what the reviewers find, so nothing is due that day.`);
  }
}

/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from "@angular/core";
import { MessageAuthor, MessageAuthorKind, type MessageBlock, MessageComponent, MessageText } from "@noldova/ui.components.angular";

@Component({
  selector: "nol-docs-message-panel-example",
  imports: [MessageComponent],
  templateUrl: "./message-panel-example.component.html",
  styleUrl: "./message-panel-example.component.css"
})
export class MessagePanelExampleComponent {
  protected readonly guide: MessageAuthor = new MessageAuthor("guide", "Guide", MessageAuthorKind.Agent);
  protected readonly editor: MessageAuthor = new MessageAuthor("editor", "Editor", MessageAuthorKind.Agent);
  protected readonly time: Date = new Date();
  protected readonly first: readonly MessageBlock[] = [new MessageText("The release notes are ready to read.")];
  protected readonly second: readonly MessageBlock[] = [new MessageText("Thanks, I'll read them on Monday before the review.")];
}

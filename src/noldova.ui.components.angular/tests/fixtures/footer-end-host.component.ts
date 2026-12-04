/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, type WritableSignal, signal } from "@angular/core";

import { IconButtonComponent } from "../../src/app/components/icon-button/icon-button.component";
import { MessageComponent } from "../../src/app/components/message/message.component";
import { MessageActionDirective } from "../../src/app/components/message/message-action.directive";
import { MessageFooterEndDirective } from "../../src/app/components/message/message-footer-end.directive";
import { MessageAuthorKind } from "../../src/app/enums/message-author-kind";
import { MessageFooterPlacement } from "../../src/app/enums/message-footer-placement";
import { MessageLayout } from "../../src/app/enums/message-layout";
import { MessageStatus } from "../../src/app/enums/message-status";
import { MessageAuthor } from "../../src/app/models/message-author";
import type { MessageBlock } from "../../src/app/models/message-block";
import { MessageText } from "../../src/app/models/message-text";

@Component({
  imports: [IconButtonComponent, MessageActionDirective, MessageComponent, MessageFooterEndDirective],
  template: `
    <div class="article" role="article" tabindex="-1" [style.width]="width()">
      <nol-message [layout]="layout()" [author]="author" [time]="time" [blocks]="blocks" [status]="status()" [actionsShown]="actionsShown()">
        <button type="button" nol-icon-button nolMessageAction class="rewind" icon="history" label="Rewind to here"></button>
        @if (ends()) {
          <button type="button" nol-icon-button nolMessageFooterEnd class="stats" icon="query_stats" label="Show stats"></button>
        }
        @if (ends() && stops()) {
          <button type="button" nol-icon-button nolMessageFooterEnd [nolMessageFooterEndPlacement]="end" class="stop" icon="stop" label="Stop"></button>
        }
      </nol-message>
    </div>
  `
})
export class FooterEndHostComponent {
  public readonly author: MessageAuthor =
    new MessageAuthor("ada", "Ada, who reviews every change before it merges and every release before it ships", MessageAuthorKind.Agent);
  public readonly time: Date = new Date(Date.now() - 120_000);
  public readonly blocks: readonly MessageBlock[] = [new MessageText("The release notes are ready.")];
  public readonly end: MessageFooterPlacement = MessageFooterPlacement.End;
  public readonly layout: WritableSignal<MessageLayout> = signal(MessageLayout.Column);
  public readonly status: WritableSignal<MessageStatus> = signal(MessageStatus.Complete);
  public readonly ends: WritableSignal<boolean> = signal(true);
  public readonly stops: WritableSignal<boolean> = signal(true);
  public readonly width: WritableSignal<string> = signal("40rem");
  public readonly actionsShown: WritableSignal<boolean> = signal(false);
}

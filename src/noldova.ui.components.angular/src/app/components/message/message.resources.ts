/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { IconName } from "../../models/icon-name.js";
import { CopyState } from "../../enums/copy-state.js";
import { CopyResources } from "../../../copy-resources.js";

export class MessageResources {
  public static readonly messageCopyLabels: Readonly<Record<CopyState, string>> = { ...CopyResources.copyLabels, [CopyState.Ready]: "Copy message" };
  public static readonly messageBlockSeparator: string = "\n\n";
  public static readonly messageCopyingLabel: string = "Copying message…";
  public static readonly messageCopyingGlyph: IconName = "progress_activity";
  public static readonly messageArticleSelector: string = "[role='article']";
  public static readonly messageAttachmentAttribute: string = "data-nol-attachment";
  public static readonly messageAttachmentSelector: string = "[data-nol-attachment]";
  public static readonly messageFeedSelector: string = "[role='feed']";
  public static readonly messageFlashAnimations: readonly string[] = ["nol-message-flash", "nol-message-flash-outline"];
  public static readonly messageFlashCancelledState: AnimationPlayState = "idle";
  public static readonly messageFlashDuration: number = 1600;
  public static readonly messageFlashDelayProperty: string = "--nol-message-flash-delay";
  public static readonly messageStreamingLabel: string = "Writing";
  public static readonly messageCancelledLabel: string = "Cancelled";
  public static readonly messageCancelledGlyph: IconName = "block";
  public static readonly messageErrorGlyph: IconName = "error";
  public static readonly messageDefaultError: string = "The message couldn't be completed.";
  public static readonly messageRetryLabel: string = "Retry";
  public static readonly messageEmptyText: string = "No text";
  public static readonly messageActionsLabel: string = "Message actions";
  public static readonly messageToolsWidthProperty: string = "--nol-message-tools-width";
  public static readonly messageSelector: string = ".nol-message";
  public static readonly messageHolderClass: string = "nol-message-holder";
  public static readonly messagePartKindAttribute: string = "data-nol-part";
  public static readonly messagePartPreviousAttribute: string = "data-nol-previous";
  public static readonly messagePartNextAttribute: string = "data-nol-next";
  public static readonly messagePartsEndAttribute: string = "data-nol-ends";
  public static readonly messagePartPicturedEndClass: string = "nol-message-part-pictured-end";
  public static readonly messagePicturedEdgeSelector: string = ".nol-markdown-pictured";
  public static readonly messageEndsInLineClass: string = "nol-message-ends-in-line";
  public static readonly messageTextPartKind: string = "text";
  public static readonly messageLinePartKind: string = "line";
  public static readonly messageAttachmentPartKind: string = "attachment";
  public static readonly messageSlotPartKind: string = "slot";
  public static readonly messagePartClass: string = "nol-message-part";
  public static readonly messagePartProseBeforeClass: string = "nol-message-part-prose-before";
  public static readonly messagePartProseAfterClass: string = "nol-message-part-prose-after";
  public static readonly messagePartLastShownClass: string = "nol-message-part-last-shown";
  public static readonly messageSeveralPartsClass: string = "nol-message-several-parts";
  public static readonly messageRunContentSelector: string = ".nol-message-run-content";
  public static readonly messageCodeEdgeSelector: string = "nol-code-block, nol-shell-run-output";
  public static readonly menuKeyReleaseDelay: number = 0;
  public static readonly markdownLinkSelector: string = "a.nol-markdown-link";
  public static readonly contextMenuEvent: "contextmenu" = "contextmenu";
  public static formatMessageLabel(author: string, time: string, isSelected: boolean): string {
    return isSelected ? `${author}, ${time}, selected` : `${author}, ${time}`;
  }
  public static formatMessageAttachment(type: string, size: string): string {
    return `${type}, ${size}`;
  }
  public static formatMessageCollapsedHeight(rem: number): string {
    return `${rem}rem`;
  }
  public static formatMessageFailure(error: string): string {
    return `reply failed: ${error}`;
  }
  public static formatMessageAnnouncement(author: string, text: string): string {
    return `${author}: ${text}`;
  }
  public static formatMessageAnnouncementKey(key: string, status: string): string {
    return `message:${key}:${status}`;
  }
}

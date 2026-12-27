/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import "@noldova/context.core";

import type { IconName } from "../../models/icon-name.js";
import { CopyState } from "../../enums/copy-state.js";
import { ToolCallKind } from "../../enums/tool-call-kind.js";
import { ToolCallStatus } from "../../enums/tool-call-status.js";

export class ToolCallComponentResources {
  public static readonly toolCallIdPrefix: string = "nol-tool-call-";
  public static readonly toolCallStateIdSuffix: string = "-state";
  public static readonly toolCallOutputLines: number = 10;
  public static readonly toolCallChildrenStep: number = 20;
  public static readonly toolCallIndentDepth: number = 3;
  public static readonly toolCallPlainIndentDepth: number = 1;
  public static readonly toolCallFollowDistance: number = 16;
  public static readonly toolCallTitleFloor: number = 3;
  public static readonly toolCallTitleNoWrap: string = "nowrap";
  public static readonly toolCallFitParts: string = ".nol-tool-call-twistie, .nol-tool-call-kind, .nol-tool-call-state-glyph, .nol-tool-call-title, .nol-tool-call-ending, .nol-tool-call-state > *, .nol-tool-call-cancel";
  public static readonly toolCallEndingSelector: string = ".nol-tool-call-ending";
  public static readonly toolCallStateSelector: string = ".nol-tool-call-state";
  public static readonly toolCallTitleSelector: string = ".nol-tool-call-title";
  public static readonly toolCallTargetSelector: string = ".nol-tool-call-target";
  public static readonly toolCallCancelSelector: string = ".nol-tool-call-cancel";
  public static readonly toolCallActionsSelector: string = ".nol-tool-call-actions";
  public static readonly toolCallKindSelector: string = ".nol-tool-call-kind";
  public static readonly toolCallStateGlyphSelector: string = ".nol-tool-call-state-glyph";
  public static readonly toolCallStatusGlyphPartSelector: string = ":scope > .nol-tool-call-status-glyph, :scope > .nol-tool-call-spinner";
  public static readonly toolCallStatusPartSelector: string = ":scope > .nol-tool-call-status";
  public static readonly toolCallTwistieSelector: string = ".nol-tool-call-twistie";
  public static readonly toolCallToggleSelector: string = ".nol-tool-call-toggle, .nol-tool-call-quiet-toggle, .nol-step-row-toggle";
  public static readonly toolCallHeaderSelector: string = ".nol-tool-call-header, .nol-tool-call-quiet-header";
  public static readonly toolCallOutputKeys: ReadonlySet<string> = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown"]);
  public static readonly toolCallKindGlyphs: Readonly<Record<ToolCallKind, IconName>> = {
    [ToolCallKind.Read]: "description",
    [ToolCallKind.Edit]: "edit",
    [ToolCallKind.RunCommand]: "terminal",
    [ToolCallKind.Search]: "search",
    [ToolCallKind.Fetch]: "download",
    [ToolCallKind.Browse]: "language",
    [ToolCallKind.Other]: "build"
  };
  public static readonly toolCallStatusGlyphs: Readonly<Record<ToolCallStatus, IconName>> = {
    [ToolCallStatus.Pending]: "schedule",
    [ToolCallStatus.AwaitingPermission]: "pan_tool",
    [ToolCallStatus.AwaitingAnswer]: "help",
    [ToolCallStatus.Running]: "progress_activity",
    [ToolCallStatus.Succeeded]: "check_circle",
    [ToolCallStatus.Failed]: "error",
    [ToolCallStatus.Cancelled]: "block",
    [ToolCallStatus.Denied]: "do_not_disturb_on"
  };
  public static readonly toolCallStatusLabels: Readonly<Record<ToolCallStatus, string>> = {
    [ToolCallStatus.Pending]: "Queued",
    [ToolCallStatus.AwaitingPermission]: "Waiting for permission",
    [ToolCallStatus.AwaitingAnswer]: "Waiting for your answer",
    [ToolCallStatus.Running]: "Running",
    [ToolCallStatus.Succeeded]: "Done",
    [ToolCallStatus.Failed]: "Failed",
    [ToolCallStatus.Cancelled]: "Cancelled",
    [ToolCallStatus.Denied]: "Denied"
  };
  public static readonly toolCallQuietStatusGlyphs: Readonly<Record<ToolCallStatus, IconName>> = {
    ...ToolCallComponentResources.toolCallStatusGlyphs,
    [ToolCallStatus.Cancelled]: "do_not_disturb_on",
    [ToolCallStatus.Denied]: "block"
  };
  public static readonly toolCallQuietStatusLabels: Readonly<Record<ToolCallStatus, string>> = {
    ...ToolCallComponentResources.toolCallStatusLabels,
    [ToolCallStatus.Succeeded]: "Worked",
    [ToolCallStatus.Cancelled]: "Stopped"
  };
  public static readonly toolCallStatusClasses: Readonly<Record<ToolCallStatus, string>> = {
    [ToolCallStatus.Pending]: "nol-tool-call-pending",
    [ToolCallStatus.AwaitingPermission]: "nol-tool-call-awaiting",
    [ToolCallStatus.AwaitingAnswer]: "nol-tool-call-awaiting-answer",
    [ToolCallStatus.Running]: "nol-tool-call-running",
    [ToolCallStatus.Succeeded]: "nol-tool-call-succeeded",
    [ToolCallStatus.Failed]: "nol-tool-call-failed",
    [ToolCallStatus.Cancelled]: "nol-tool-call-cancelled",
    [ToolCallStatus.Denied]: "nol-tool-call-denied"
  };
  public static readonly toolCallPlainNamedStatuses: ReadonlySet<ToolCallStatus> = new Set([ToolCallStatus.Failed, ToolCallStatus.Denied, ToolCallStatus.Cancelled]);
  public static readonly toolCallPlainCancelledLabel: string = "Stopped";
  public static readonly toolCallPlainErrorLength: number = 40;
  public static readonly toolCallStateSeparator: string = ", ";
  public static readonly toolCallCopyInputLabels: Readonly<Record<CopyState, string>> = {
    [CopyState.Ready]: "Copy input",
    [CopyState.Copied]: "Copied",
    [CopyState.Failed]: "Couldn't copy"
  };
  public static readonly toolCallCopyOutputLabels: Readonly<Record<CopyState, string>> = {
    [CopyState.Ready]: "Copy output",
    [CopyState.Copied]: "Copied",
    [CopyState.Failed]: "Couldn't copy"
  };
  public static readonly toolCallCopyPartLabels: Readonly<Record<CopyState, string>> = {
    ...ToolCallComponentResources.toolCallCopyOutputLabels,
    [CopyState.Ready]: "Copy this part"
  };
  public static readonly toolCallCopyCommandLabels: Readonly<Record<CopyState, string>> = {
    ...ToolCallComponentResources.toolCallCopyInputLabels,
    [CopyState.Ready]: "Copy command"
  };
  public static readonly toolCallInputLabel: string = "Input";
  public static readonly toolCallCommandLabel: string = "Command";
  public static readonly toolCallOutputLabel: string = "Output";
  public static readonly toolCallOutputLoading: string = "Loading output";
  public static readonly toolCallOutputFailed: string = "The output couldn't load.";
  public static readonly toolCallFullOutputLabel: string = "Show full output";
  public static readonly toolCallFullOutputLoading: string = "Loading full output";
  public static readonly toolCallFullOutputSpinnerDelay: number = 1000;
  public static readonly toolCallFullOutputFailed: string = "The full output couldn't load.";
  public static readonly toolCallRetryLabel: string = "Retry";
  public static readonly toolCallCancelGlyph: IconName = "stop_circle";
  public static readonly toolCallCancelLabel: string = "Cancel";
  public static readonly toolCallErrorGlyph: IconName = "error";
  public static readonly toolCallNoteSeparator: string = " · ";
  public static formatToolCallShowAllLines(count: number): string {
    return `Show all ${count} lines`;
  }
  public static formatToolCallShowMore(count: number): string {
    return `Show ${count} more`;
  }
  public static formatToolCallDepth(depth: number): string {
    return `Depth ${depth}`;
  }
  public static formatToolCallNested(count: number): string {
    return count === 1 ? "1 nested call" : `${count} nested calls`;
  }
  public static formatToolCallChildren(title: string): string {
    return `Calls in ${title}`;
  }
  public static formatToolCallTitleNote(title: string, note: string | null): string {
    return Object.isNull(note) ? title : `${title}${ToolCallComponentResources.toolCallNoteSeparator}${note}`;
  }
  public static formatToolCallOpenTarget(target: string): string {
    return `Open ${target}`;
  }
  public static formatToolCallCancel(label: string, title: string): string {
    return `${label} ${title}`;
  }
  public static formatToolCallCompactState(status: string, error: string | null): string {
    return Object.isNull(error) ? status : `${status}, ${error}`;
  }
  public static formatToolCallEnding(status: string, error: string | null): string {
    return Object.isNull(error) ? status : `${status} (${error})`;
  }
  public static formatToolCallEnded(title: string, status: string): string {
    return `${title}: ${status}`;
  }
  public static formatToolCallEndedKey(id: string, status: string): string {
    return `${ToolCallComponentResources.toolCallEndedKeyPrefix}${id}-${status}`;
  }
  public static readonly toolCallEndedKeyPrefix: string = "nol-tool-call-ended-";
}

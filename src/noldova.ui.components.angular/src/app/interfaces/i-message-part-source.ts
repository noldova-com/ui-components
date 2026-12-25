/**
 * @license
 * Copyright (c) Noldova.
 *
 * This source code is licensed under the license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { OutputEmitterRef, Signal, TemplateRef } from "@angular/core";

import type { LinkMenuEvent } from "../models/link-menu-event.js";
import type { LinkOpenEvent } from "../models/link-open-event.js";
import type { MarkdownLinkSchemes } from "../models/markdown-link-schemes.js";
import type { MentionCandidate } from "../models/mention-candidate.js";
import type { MessageBlock } from "../models/message-block.js";
import type { ShellRun } from "../models/shell-run.js";
import type { ILinkReferenceSource } from "./i-link-reference-source.js";

export interface IMessagePartSource {
  readonly isStreaming: Signal<boolean>;
  readonly isGradual: Signal<boolean>;
  readonly isFromEnd: Signal<boolean>;
  readonly canCollapse: Signal<boolean>;
  readonly entering: Signal<ReadonlySet<MessageBlock>>;
  readonly slotTemplates: Signal<ReadonlyMap<string, TemplateRef<unknown>>>;
  readonly revealBurst: Signal<number>;
  readonly mentions: Signal<readonly MentionCandidate[]>;
  readonly mentionNames: Signal<boolean>;
  readonly fileLinks: Signal<boolean>;
  readonly folderLinks: Signal<ReadonlySet<string>>;
  readonly references: Signal<ILinkReferenceSource | null>;
  readonly linkSchemes: Signal<MarkdownLinkSchemes>;
  readonly shellRuns: Signal<boolean>;
  readonly math: Signal<boolean>;
  readonly linkActivate: OutputEmitterRef<string>;
  readonly linkOpen: OutputEmitterRef<LinkOpenEvent>;
  readonly linkMenu: OutputEmitterRef<LinkMenuEvent>;
  readonly fileActivate: OutputEmitterRef<string>;
  readonly shellRun: OutputEmitterRef<ShellRun>;
  readonly attachmentOpen: OutputEmitterRef<string>;
}
